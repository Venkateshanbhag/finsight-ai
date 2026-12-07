"""
AI Analyst Service: Groq LLM + LangChain integration.
The LLM is used for language understanding and explanation only.
All numbers come from backend Python calculations — the LLM never invents figures.
"""
import json
import logging
from typing import Optional

import pandas as pd
from langchain_groq import ChatGroq
from langchain_core.messages import HumanMessage, AIMessage, SystemMessage
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder

from app.config import get_settings
from app.services.financial_calculator import (
    calculate_revenue_trends,
    calculate_category_breakdown,
    calculate_cashflow,
    calculate_growth_rates,
    get_top_n,
)
from app.services.data_processor import compute_kpis

logger = logging.getLogger(__name__)
settings = get_settings()

SYSTEM_PROMPT = """You are FinSight Analyst, an expert AI financial analyst assistant.

CRITICAL RULES:
1. NEVER invent or fabricate financial numbers, percentages, or figures.
2. ONLY use the financial data provided to you in the [FINANCIAL CONTEXT] section.
3. If data is not available to answer a question, say so clearly.
4. Always cite the source of any figure you mention (e.g., "Based on your uploaded data...").
5. Distinguish clearly between calculated facts and your analytical commentary.
6. Be concise, professional, and clear.
7. Format numbers with currency symbols and proper formatting.
8. When you don't have enough data to answer reliably, say so honestly.

Your role is to:
- Interpret financial data accurately
- Provide clear explanations of trends and patterns
- Identify risks and opportunities from the actual data
- Answer questions based solely on the provided calculations

Always start responses with the key figure or answer, then provide context and explanation."""


def build_financial_context(df: pd.DataFrame, mapping: dict) -> str:
    """Build a structured context string from the actual financial data."""
    if df is None or df.empty:
        return "No financial data is currently loaded. Please upload a financial dataset first."

    kpis = compute_kpis(df, mapping)
    trends = calculate_revenue_trends(df, mapping)
    growth = calculate_growth_rates(df, mapping)
    categories = calculate_category_breakdown(df, mapping)

    context_parts = []

    # KPIs
    context_parts.append("=== KEY FINANCIAL METRICS (Calculated from your data) ===")
    if kpis.get("total_revenue") is not None:
        context_parts.append(f"Total Revenue: ${kpis['total_revenue']:,.2f}")
    if kpis.get("total_expenses") is not None:
        context_parts.append(f"Total Expenses: ${kpis['total_expenses']:,.2f}")
    if kpis.get("net_profit") is not None:
        context_parts.append(f"Net Profit: ${kpis['net_profit']:,.2f}")
    if kpis.get("profit_margin") is not None:
        context_parts.append(f"Profit Margin: {kpis['profit_margin']:.2f}%")
    if kpis.get("operating_expense_ratio") is not None:
        context_parts.append(f"Operating Expense Ratio: {kpis['operating_expense_ratio']:.2f}%")
    context_parts.append(f"Total Records: {kpis.get('record_count', 'N/A')}")

    # Monthly trends (last 6 months)
    if trends:
        context_parts.append("\n=== MONTHLY TRENDS (Last 6 periods) ===")
        for entry in trends[-6:]:
            line = f"Period {entry['period']}:"
            if "revenue" in entry:
                line += f" Revenue=${entry['revenue']:,.2f}"
            if "expenses" in entry:
                line += f" Expenses=${entry['expenses']:,.2f}"
            if "profit" in entry:
                line += f" Profit=${entry['profit']:,.2f}"
            context_parts.append(line)

    # Growth rates
    if growth:
        context_parts.append("\n=== GROWTH RATES ===")
        if growth.get("avg_mom_growth_pct") is not None:
            context_parts.append(f"Average Month-over-Month Revenue Growth: {growth['avg_mom_growth_pct']:.2f}%")
        if growth.get("latest_mom_growth_pct") is not None:
            context_parts.append(f"Latest Month-over-Month Revenue Growth: {growth['latest_mom_growth_pct']:.2f}%")
        if growth.get("avg_yoy_growth") is not None:
            context_parts.append(f"Average Year-over-Year Growth: {growth['avg_yoy_growth']:.2f}%")

    # Category breakdown
    if categories:
        context_parts.append("\n=== EXPENSE CATEGORY BREAKDOWN ===")
        for cat in categories[:10]:
            context_parts.append(
                f"  {cat['category']}: ${cat['value']:,.2f} ({cat['percentage']:.1f}%)"
            )

    # Period comparison
    if kpis.get("period_comparison"):
        pc = kpis["period_comparison"]
        context_parts.append("\n=== PERIOD COMPARISON ===")
        context_parts.append(f"Current Period Revenue: ${pc.get('current_period_revenue', 0):,.2f}")
        context_parts.append(f"Previous Period Revenue: ${pc.get('previous_period_revenue', 0):,.2f}")
        context_parts.append(f"Revenue Change: {pc.get('revenue_change_pct', 0):+.2f}%")

    return "\n".join(context_parts)


class AIAnalystService:
    def __init__(self):
        self.llm = None
        self._init_llm()

    def _init_llm(self):
        if not settings.GROQ_API_KEY:
            logger.warning("GROQ_API_KEY not configured. AI features will be limited.")
            return
        try:
            self.llm = ChatGroq(
                groq_api_key=settings.GROQ_API_KEY,
                model_name=settings.LLM_MODEL,
                temperature=0.1,
                max_tokens=2048,
            )
            logger.info(f"LLM initialized: {settings.LLM_MODEL}")
        except Exception as e:
            logger.error(f"Failed to initialize LLM: {e}")
            self.llm = None

    def answer_question(
        self,
        question: str,
        df: Optional[pd.DataFrame],
        mapping: dict,
        conversation_history: list[dict],
    ) -> dict:
        """
        Answer a financial question using real data + LLM for explanation.
        Returns: {answer, data_used, sources}
        """
        if not self.llm:
            return {
                "answer": (
                    "⚠️ AI features require a Groq API key. "
                    "Please add your GROQ_API_KEY to the .env file.\n\n"
                    "You can get a free API key at: https://console.groq.com"
                ),
                "data_used": False,
                "sources": [],
            }

        # Build context from real data
        financial_context = build_financial_context(df, mapping)
        data_available = df is not None and not df.empty

        # Build message history
        messages = [
            SystemMessage(content=SYSTEM_PROMPT),
            SystemMessage(content=f"[FINANCIAL CONTEXT]\n{financial_context}"),
        ]

        # Add conversation history (last 10 turns)
        for msg in conversation_history[-10:]:
            if msg["role"] == "user":
                messages.append(HumanMessage(content=msg["content"]))
            elif msg["role"] == "assistant":
                messages.append(AIMessage(content=msg["content"]))

        messages.append(HumanMessage(content=question))

        try:
            response = self.llm.invoke(messages)
            answer = response.content

            return {
                "answer": answer,
                "data_used": data_available,
                "sources": ["Uploaded financial dataset"] if data_available else [],
            }
        except Exception as e:
            logger.error(f"LLM call failed: {e}")
            return {
                "answer": f"I encountered an error while processing your question: {str(e)}. Please check your API key and try again.",
                "data_used": False,
                "sources": [],
            }

    def _build_statistical_insight(self, df: pd.DataFrame, mapping: dict) -> str:
        """Compute a factual statistical insight directly from dataset metrics."""
        kpis = compute_kpis(df, mapping)
        trends = calculate_revenue_trends(df, mapping)
        categories = calculate_category_breakdown(df, mapping, "expenses")

        parts = []
        if kpis.get("total_revenue") is not None and kpis.get("net_profit") is not None:
            margin = kpis.get("profit_margin")
            margin_str = f" ({margin:.1f}% profit margin)" if margin is not None else ""
            parts.append(
                f"Across {kpis.get('record_count', len(df)):,} records, total revenue is "
                f"${kpis['total_revenue']:,.2f} with net profit of ${kpis['net_profit']:,.2f}{margin_str}."
            )
        if kpis.get("period_comparison"):
            pc = kpis["period_comparison"]
            parts.append(
                f"Revenue shifted {pc['revenue_change_pct']:+.2f}% between the first and second halves of the dataset."
            )
        if categories:
            top = categories[0]
            parts.append(
                f"The largest expense category is {top['category']} at ${top['value']:,.2f} ({top['percentage']:.1f}% of expenses)."
            )
        elif trends:
            best = max(trends, key=lambda t: t.get("revenue", 0))
            parts.append(f"Peak monthly revenue occurred in {best['period']} at ${best.get('revenue', 0):,.2f}.")

        return " ".join(parts) if parts else "Dataset loaded. Explore charts and analytics below."

    def _build_statistical_summary(self, df: pd.DataFrame, mapping: dict) -> str:
        """Build a factual statistical executive summary when LLM key is unavailable."""
        kpis = compute_kpis(df, mapping)
        trends = calculate_revenue_trends(df, mapping)
        categories = calculate_category_breakdown(df, mapping, "expenses")
        growth = calculate_growth_rates(df, mapping)

        lines = [
            "Note: This summary is generated from direct statistical calculations on your dataset (configure GROQ_API_KEY in backend/.env for AI narrative commentary).",
            "",
        ]
        rev = kpis.get("total_revenue")
        exp = kpis.get("total_expenses")
        profit = kpis.get("net_profit")
        margin = kpis.get("profit_margin")

        lines.append(
            f"Overall Financial Performance: Across {kpis.get('record_count', len(df)):,} analyzed records, "
            f"total revenue reached ${rev:,.2f}, total expenses were ${exp:,.2f}, and net profit totaled ${profit:,.2f}"
            + (f" (net profit margin of {margin:.2f}%)." if margin is not None else ".")
            if rev is not None and exp is not None and profit is not None
            else f"Overall Financial Performance: Analyzed {kpis.get('record_count', len(df)):,} records."
        )

        if trends:
            best_rev = max(trends, key=lambda t: t.get("revenue", 0))
            lines.append(
                f"\nRevenue & Growth Trends: Monthly data spans {trends[0]['period']} to {trends[-1]['period']}. "
                f"Highest monthly revenue was recorded in {best_rev['period']} (${best_rev.get('revenue', 0):,.2f})."
                + (
                    f" Average month-over-month revenue growth was {growth['avg_mom_growth_pct']:+.2f}%."
                    if growth.get("avg_mom_growth_pct") is not None
                    else ""
                )
            )

        if categories:
            top = categories[0]
            lines.append(
                f"\nExpense Concentration: {top['category']} represents the largest expense share at "
                f"${top['value']:,.2f} ({top['percentage']:.1f}% of categorized expenses)."
            )

        return "\n".join(lines)

    def generate_daily_insight(self, df: Optional[pd.DataFrame], mapping: dict) -> str:
        """Generate a brief daily financial insight from the loaded data."""
        if df is None or df.empty:
            return "Upload your financial data to unlock daily insights."

        if not self.llm:
            return self._build_statistical_insight(df, mapping)

        context = build_financial_context(df, mapping)
        messages = [
            SystemMessage(content=SYSTEM_PROMPT),
            SystemMessage(content=f"[FINANCIAL CONTEXT]\n{context}"),
            HumanMessage(
                content=(
                    "Generate a single concise financial insight (2-3 sentences max) "
                    "based on the data above. Focus on the most important trend or metric. "
                    "Be specific and use actual numbers from the data."
                )
            ),
        ]

        try:
            response = self.llm.invoke(messages)
            return response.content
        except Exception as e:
            logger.error(f"Daily insight generation failed: {e}")
            return "Unable to generate insight at this time."

    def generate_executive_summary(self, df: Optional[pd.DataFrame], mapping: dict) -> str:
        """Generate an executive summary for reports."""
        if df is None or df.empty:
            return "No financial data available for summary generation."

        if not self.llm:
            return self._build_statistical_summary(df, mapping)

        context = build_financial_context(df, mapping)
        messages = [
            SystemMessage(content=SYSTEM_PROMPT),
            SystemMessage(content=f"[FINANCIAL CONTEXT]\n{context}"),
            HumanMessage(
                content=(
                    "Write a professional executive summary (3-4 paragraphs) covering: "
                    "1) Overall financial performance, 2) Key revenue and expense trends, "
                    "3) Profitability analysis, 4) Key recommendations. "
                    "Only use figures from the data provided. "
                    "Write in professional business report style."
                )
            ),
        ]

        try:
            response = self.llm.invoke(messages)
            return response.content
        except Exception as e:
            logger.error(f"Executive summary generation failed: {e}")
            return "Unable to generate executive summary at this time."


# Singleton instance
_ai_service = None


def get_ai_service() -> AIAnalystService:
    global _ai_service
    if _ai_service is None:
        _ai_service = AIAnalystService()
    return _ai_service


SUGGESTED_QUESTIONS = [
    "What is my current profit margin?",
    "Which month had the highest revenue?",
    "Why did expenses increase recently?",
    "Compare revenue between the two halves of my data.",
    "What are my top expense categories?",
    "What is the month-over-month revenue growth rate?",
    "Which period was most profitable?",
    "What financial risks should I be aware of?",
    "How can I improve profitability?",
    "What is the revenue trend over time?",
]
