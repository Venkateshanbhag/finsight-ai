from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean, Text, JSON
from sqlalchemy.sql import func
from app.database import Base


class UploadedFile(Base):
    __tablename__ = "uploaded_files"

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String(255), nullable=False)
    original_filename = Column(String(255), nullable=False)
    file_type = Column(String(50), nullable=False)  # csv, xlsx, pdf
    file_size = Column(Integer, nullable=False)  # bytes
    file_path = Column(String(500), nullable=False)
    status = Column(String(50), default="pending")  # pending, processed, error
    row_count = Column(Integer, nullable=True)
    column_mapping = Column(JSON, nullable=True)  # detected column mappings
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    processed_at = Column(DateTime(timezone=True), nullable=True)


class FinancialRecord(Base):
    __tablename__ = "financial_records"

    id = Column(Integer, primary_key=True, index=True)
    file_id = Column(Integer, nullable=False, index=True)
    date = Column(DateTime(timezone=True), nullable=True)
    revenue = Column(Float, nullable=True)
    expenses = Column(Float, nullable=True)
    profit = Column(Float, nullable=True)
    category = Column(String(255), nullable=True)
    description = Column(Text, nullable=True)
    raw_data = Column(JSON, nullable=True)  # original row
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class ConversationHistory(Base):
    __tablename__ = "conversation_history"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String(255), nullable=False, index=True)
    role = Column(String(50), nullable=False)  # user, assistant
    content = Column(Text, nullable=False)
    metadata = Column(JSON, nullable=True)  # contains calculations used
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class AnomalyRecord(Base):
    __tablename__ = "anomaly_records"

    id = Column(Integer, primary_key=True, index=True)
    file_id = Column(Integer, nullable=False, index=True)
    record_id = Column(Integer, nullable=True)
    anomaly_type = Column(String(100), nullable=False)
    severity = Column(String(50), nullable=False)  # low, medium, high, critical
    description = Column(Text, nullable=False)
    detection_method = Column(String(100), nullable=False)
    details = Column(JSON, nullable=True)
    is_reviewed = Column(Boolean, default=False)
    reviewed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
