import os
import uuid
from typing import List, Dict, Any
from langchain.text_splitter import RecursiveCharacterTextSplitter
from pypdf import PdfReader
import docx
import pandas as pd

class DocumentProcessor:
    def __init__(self, chunk_size=1000, chunk_overlap=200):
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
            length_function=len,
        )

    def extract_text(self, file_path: str, file_type: str) -> List[Dict[str, Any]]:
        """
        Extract text from file and return a list of pages/sections with metadata.
        Returns list of dicts: {"text": str, "page": int}
        """
        extracted_content = []

        try:
            if file_type == 'application/pdf' or file_path.endswith('.pdf'):
                reader = PdfReader(file_path)
                for i, page in enumerate(reader.pages):
                    text = page.extract_text()
                    if text:
                        extracted_content.append({"text": text, "page": i + 1})

            elif file_type == 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' or file_path.endswith('.docx'):
                doc = docx.Document(file_path)
                text = "\n".join([para.text for para in doc.paragraphs])
                extracted_content.append({"text": text, "page": 1})

            elif file_type == 'text/csv' or file_path.endswith('.csv'):
                df = pd.read_csv(file_path)
                text = df.to_string()
                extracted_content.append({"text": text, "page": 1})

            elif file_type == 'text/plain' or file_path.endswith('.txt') or file_path.endswith('.md'):
                with open(file_path, 'r', encoding='utf-8') as f:
                    text = f.read()
                extracted_content.append({"text": text, "page": 1})
            else:
                raise ValueError(f"Unsupported file type: {file_type}")
                
        except Exception as e:
            print(f"Error extracting text from {file_path}: {str(e)}")
            raise e

        return extracted_content

    def process_document(self, file_path: str, file_name: str, file_type: str, document_id: str) -> List[Dict[str, Any]]:
        """
        Extract text and split into chunks with metadata.
        """
        raw_content = self.extract_text(file_path, file_type)
        chunks = []

        for section in raw_content:
            text = section["text"]
            page = section["page"]
            
            # Split text into chunks
            split_texts = self.text_splitter.split_text(text)
            
            for text_chunk in split_texts:
                chunk_id = str(uuid.uuid4())
                metadata = {
                    "document_id": document_id,
                    "file_name": file_name,
                    "page_number": page,
                    "chunk_id": chunk_id,
                    "source": "uploaded_document"
                }
                chunks.append({
                    "id": chunk_id,
                    "text": text_chunk,
                    "metadata": metadata
                })

        return chunks
