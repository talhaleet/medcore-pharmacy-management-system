import os
import random
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import User, PasswordResetOTP, ContactMessage
from ..auth_utils import hash_password, verify_password, create_access_token, get_current_user
from ..email_utils import send_email

router = APIRouter(prefix="/api", tags=["Auth & Contact"])


class SignupRequest(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    role: str = "Pharmacist"
    phone: str = ""


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    email: EmailStr
    otp_code: str
    new_password: str


class ContactRequest(BaseModel):
    name: str
    email: EmailStr
    subject: str
    message: str


@router.post("/auth/signup")
def signup(data: SignupRequest, db: Session = Depends(get_db)):
    if len(data.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters.")
    existing = db.query(User).filter(User.email == data.email.lower()).first()
    if existing:
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    valid_roles = {"Administrator", "Pharmacist", "Cashier"}
    role = data.role if data.role in valid_roles else "Pharmacist"

    user = User(
        full_name=data.full_name.strip(),
        email=data.email.lower().strip(),
        password_hash=hash_password(data.password),
        role=role,
        phone=data.phone.strip(),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(user)
    return {
        "access_token": token,
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
            "role": user.role,
            "phone": user.phone,
        },
    }


@router.post("/auth/login")
def login(data: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email.lower().strip()).first()
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")

    token = create_access_token(user)
    return {
        "access_token": token,
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
            "role": user.role,
            "phone": user.phone,
        },
    }


@router.get("/auth/me")
def get_me(current_user: User = Depends(get_current_user)):
    return {
        "id": current_user.id,
        "full_name": current_user.full_name,
        "email": current_user.email,
        "role": current_user.role,
        "phone": current_user.phone,
    }


@router.post("/auth/forgot-password")
def forgot_password(data: ForgotPasswordRequest, db: Session = Depends(get_db)):
    email = data.email.lower().strip()
    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(status_code=404, detail="No account found with this email address.")

    otp = f"{random.randint(100000, 999999)}"
    record = PasswordResetOTP(
        email=email,
        otp_code=otp,
        expires_at=datetime.utcnow() + timedelta(minutes=15),
        used=False,
    )
    db.add(record)
    db.commit()

    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 10px;">
      <h2 style="color: #0f766e; margin-top: 0;">MedCore Pharmacy — Password Reset</h2>
      <p>Hello <strong>{user.full_name}</strong>,</p>
      <p>Use the 6-digit verification code below to reset your password. This code expires in 15 minutes.</p>
      <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #0f172a; background: #f1f5f9; padding: 14px; text-align: center; border-radius: 8px; margin: 18px 0;">
        {otp}
      </div>
      <p style="font-size: 12px; color: #64748b;">If you did not request this, you can safely ignore this email.</p>
    </div>
    """
    sent = send_email(email, "Your Password Reset Code — MedCore Pharmacy", html)
    return {
        "message": "A 6-digit reset code has been sent to your email." if sent else "Reset code generated (SMTP unavailable).",
        "email_sent": sent,
    }


@router.post("/auth/reset-password")
def reset_password(data: ResetPasswordRequest, db: Session = Depends(get_db)):
    if len(data.new_password) < 6:
        raise HTTPException(status_code=400, detail="New password must be at least 6 characters.")
    email = data.email.lower().strip()
    otp_rec = (
        db.query(PasswordResetOTP)
        .filter(
            PasswordResetOTP.email == email,
            PasswordResetOTP.otp_code == data.otp_code.strip(),
            PasswordResetOTP.used == False,
        )
        .order_by(PasswordResetOTP.created_at.desc())
        .first()
    )
    if not otp_rec or otp_rec.expires_at < datetime.utcnow():
        raise HTTPException(status_code=400, detail="Invalid or expired verification code.")

    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(status_code=404, detail="User account not found.")

    user.password_hash = hash_password(data.new_password)
    otp_rec.used = True
    db.commit()
    return {"message": "Password reset successfully. You can now sign in."}


@router.post("/contact")
def submit_contact(data: ContactRequest, db: Session = Depends(get_db)):
    msg = ContactMessage(
        name=data.name.strip(),
        email=data.email.lower().strip(),
        subject=data.subject.strip(),
        message=data.message.strip(),
    )
    db.add(msg)
    db.commit()

    admin_email = os.getenv("SMTP_EMAIL", "talhaleet@gmail.com")
    html = f"""
    <div style="font-family: Arial, sans-serif; padding: 18px;">
      <h3 style="color: #0f766e;">New Contact Message — MedCore Pharmacy</h3>
      <p><strong>From:</strong> {msg.name} ({msg.email})</p>
      <p><strong>Subject:</strong> {msg.subject}</p>
      <p><strong>Message:</strong><br/>{msg.message}</p>
    </div>
    """
    sent = send_email(admin_email, f"[MedCore Contact] {msg.subject}", html)
    return {"message": "Thank you! Your message has been received.", "email_sent": sent}
