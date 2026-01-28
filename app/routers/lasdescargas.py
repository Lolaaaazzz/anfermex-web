from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional, Dict
from pydantic import BaseModel
from sqlalchemy import text
from datetime import datetime

from ..db import get_db
from ..auth import get_current_user

router = APIRouter(prefix="/api/lasdescargas", tags=["lasdescargas"])
