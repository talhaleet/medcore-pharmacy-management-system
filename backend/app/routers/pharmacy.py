from datetime import date, datetime, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import (
    User, Medicine, MedicineBatch, UnavailableRequest,
    Sale, SaleItem, Supplier, PurchaseOrder
)
from ..auth_utils import get_current_user

router = APIRouter(prefix="/api", tags=["Pharmacy Operations (SP1-SP5)"])


# ===================== SCHEMAS =====================
class MedicineCreate(BaseModel):
    sku: str
    name: str
    generic_name: str
    category: str = "General"
    purchase_price: float
    selling_price: float
    reorder_threshold: int = 20
    initial_batch_number: Optional[str] = None
    initial_quantity: int = 0
    initial_expiry_date: Optional[date] = None


class BatchCreate(BaseModel):
    batch_number: str
    quantity: int
    expiry_date: date


class UnavailableCreate(BaseModel):
    medicine_name: str
    notes: str = ""


class SaleItemInput(BaseModel):
    medicine_id: int
    batch_id: Optional[int] = None
    quantity: int


class SaleCreate(BaseModel):
    customer_name: str = "Walk-in Customer"
    discount_pct: float = 0.0
    tax_pct: float = 0.0
    payment_method: str = "Cash"
    items: List[SaleItemInput]


class SupplierCreate(BaseModel):
    name: str
    contact_person: str
    phone: str
    email: str
    lead_time_hours: int = 18
    rating: float = 4.5


class PurchaseOrderCreate(BaseModel):
    supplier_id: int
    medicine_id: int
    quantity: int
    unit_cost: float
    expected_date: date
    notes: str = ""


class ReceiveShipmentInput(BaseModel):
    valid: bool = True
    batch_number: Optional[str] = None
    expiry_date: Optional[date] = None
    notes: str = ""


# ===================== HELPER =====================
def serialize_medicine(m: Medicine):
    today = date.today()
    active_batches = sorted(
        [b for b in m.batches if b.status == "Active" and b.quantity > 0],
        key=lambda x: x.expiry_date,
    )
    valid_batches = [b for b in active_batches if b.expiry_date >= today]
    expired_batches = [b for b in active_batches if b.expiry_date < today]
    total_valid_qty = sum(b.quantity for b in valid_batches)
    nearest_expiry = valid_batches[0].expiry_date.isoformat() if valid_batches else None
    return {
        "id": m.id,
        "sku": m.sku,
        "name": m.name,
        "generic_name": m.generic_name,
        "category": m.category,
        "purchase_price": m.purchase_price,
        "selling_price": m.selling_price,
        "reorder_threshold": m.reorder_threshold,
        "total_valid_qty": total_valid_qty,
        "is_low_stock": total_valid_qty <= m.reorder_threshold,
        "has_expired_on_shelf": len(expired_batches) > 0,
        "nearest_expiry": nearest_expiry,
        "batches": [
            {
                "id": b.id,
                "batch_number": b.batch_number,
                "quantity": b.quantity,
                "expiry_date": b.expiry_date.isoformat(),
                "status": b.status,
                "is_expired": b.expiry_date < today,
                "days_to_expiry": (b.expiry_date - today).days,
            }
            for b in sorted(m.batches, key=lambda x: x.expiry_date)
        ],
    }


# ===================== DASHBOARD =====================
@router.get("/dashboard")
def get_dashboard(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    today = date.today()
    meds = db.query(Medicine).all()
    med_list = [serialize_medicine(m) for m in meds]

    low_stock_count = sum(1 for m in med_list if m["is_low_stock"])
    expired_batches_count = sum(
        1 for m in meds for b in m.batches if b.status == "Active" and b.quantity > 0 and b.expiry_date < today
    )
    near_expiry_count = sum(
        1 for m in meds for b in m.batches
        if b.status == "Active" and b.quantity > 0 and today <= b.expiry_date <= today + timedelta(days=60)
    )

    completed_sales = db.query(Sale).filter(Sale.status == "Completed").order_by(Sale.created_at.desc()).all()
    total_revenue = round(sum(s.total_amount for s in completed_sales), 2)
    pending_pos = db.query(PurchaseOrder).filter(PurchaseOrder.status.in_(["Pending", "Overdue", "Defective Claim"])).count()

    return {
        "kpis": {
            "total_medicines": len(meds),
            "total_revenue_pkr": total_revenue,
            "total_sales_count": len(completed_sales),
            "low_stock_alerts": low_stock_count,
            "expired_on_shelf": expired_batches_count,
            "near_expiry_60d": near_expiry_count,
            "active_purchase_orders": pending_pos,
        },
        "recent_sales": [
            {
                "id": s.id,
                "invoice_number": s.invoice_number,
                "customer_name": s.customer_name,
                "total_amount": s.total_amount,
                "payment_method": s.payment_method,
                "status": s.status,
                "created_at": s.created_at.isoformat(),
            }
            for s in completed_sales[:6]
        ],
    }


# ===================== SP1: CHECK STOCK & EXPIRY (FEFO) =====================
@router.get("/medicines")
def list_medicines(
    q: str = Query("", description="Search by name, generic, or SKU"),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    query = db.query(Medicine)
    if q.strip():
        like = f"%{q.strip()}%"
        query = query.filter(
            (Medicine.name.ilike(like)) | (Medicine.generic_name.ilike(like)) | (Medicine.sku.ilike(like))
        )
    meds = query.order_by(Medicine.name.asc()).all()
    return [serialize_medicine(m) for m in meds]


@router.get("/medicines/{medicine_id}/alternatives")
def get_generic_alternatives(medicine_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    med = db.query(Medicine).filter(Medicine.id == medicine_id).first()
    if not med:
        raise HTTPException(status_code=404, detail="Medicine not found")
    alts = (
        db.query(Medicine)
        .filter(Medicine.generic_name.ilike(med.generic_name), Medicine.id != med.id)
        .all()
    )
    return [serialize_medicine(a) for a in alts]


@router.post("/medicines")
def create_medicine(data: MedicineCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if db.query(Medicine).filter(Medicine.sku == data.sku.strip()).first():
        raise HTTPException(status_code=409, detail="SKU already exists.")
    med = Medicine(
        sku=data.sku.strip(),
        name=data.name.strip(),
        generic_name=data.generic_name.strip(),
        category=data.category.strip(),
        purchase_price=data.purchase_price,
        selling_price=data.selling_price,
        reorder_threshold=data.reorder_threshold,
    )
    db.add(med)
    db.commit()
    db.refresh(med)

    if data.initial_batch_number and data.initial_quantity > 0 and data.initial_expiry_date:
        batch = MedicineBatch(
            medicine_id=med.id,
            batch_number=data.initial_batch_number.strip(),
            quantity=data.initial_quantity,
            expiry_date=data.initial_expiry_date,
            status="Active",
        )
        db.add(batch)
        db.commit()
        db.refresh(med)
    return serialize_medicine(med)


@router.post("/medicines/{medicine_id}/batches")
def add_batch(medicine_id: int, data: BatchCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    med = db.query(Medicine).filter(Medicine.id == medicine_id).first()
    if not med:
        raise HTTPException(status_code=404, detail="Medicine not found")
    b = MedicineBatch(
        medicine_id=med.id,
        batch_number=data.batch_number.strip(),
        quantity=data.quantity,
        expiry_date=data.expiry_date,
        status="Active",
    )
    db.add(b)
    db.commit()
    db.refresh(med)
    return serialize_medicine(med)


@router.patch("/batches/{batch_id}/quarantine")
def quarantine_batch(batch_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    b = db.query(MedicineBatch).filter(MedicineBatch.id == batch_id).first()
    if not b:
        raise HTTPException(status_code=404, detail="Batch not found")
    b.status = "Quarantined"
    db.commit()
    return {"message": f"Batch {b.batch_number} moved to quarantine.", "batch_id": b.id}


@router.get("/unavailable-requests")
def list_unavailable(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    rows = db.query(UnavailableRequest).order_by(UnavailableRequest.created_at.desc()).limit(30).all()
    return [
        {"id": r.id, "medicine_name": r.medicine_name, "requested_by": r.requested_by, "notes": r.notes, "created_at": r.created_at.isoformat()}
        for r in rows
    ]


@router.post("/unavailable-requests")
def log_unavailable(data: UnavailableCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    rec = UnavailableRequest(medicine_name=data.medicine_name.strip(), requested_by=user.full_name, notes=data.notes.strip())
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return {"id": rec.id, "medicine_name": rec.medicine_name, "message": "Unavailable medicine logged."}


# ===================== SP2: PROCESS SALE & BILLING (POS) =====================
@router.post("/sales")
def create_sale(data: SaleCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if not data.items:
        raise HTTPException(status_code=400, detail="Add at least one medicine to the bill.")
    today = date.today()
    subtotal = 0.0
    prepared_items = []

    for item in data.items:
        med = db.query(Medicine).filter(Medicine.id == item.medicine_id).first()
        if not med:
            raise HTTPException(status_code=404, detail=f"Medicine ID {item.medicine_id} not found.")
        if item.quantity <= 0:
            raise HTTPException(status_code=400, detail="Quantity must be greater than zero.")

        # FEFO batch selection (earliest non-expired active batch)
        if item.batch_id:
            batch = db.query(MedicineBatch).filter(
                MedicineBatch.id == item.batch_id, MedicineBatch.status == "Active", MedicineBatch.expiry_date >= today
            ).first()
        else:
            batch = (
                db.query(MedicineBatch)
                .filter(
                    MedicineBatch.medicine_id == med.id,
                    MedicineBatch.status == "Active",
                    MedicineBatch.quantity >= item.quantity,
                    MedicineBatch.expiry_date >= today,
                )
                .order_by(MedicineBatch.expiry_date.asc())
                .first()
            )
        if not batch or batch.quantity < item.quantity:
            raise HTTPException(status_code=400, detail=f"Insufficient valid non-expired stock for {med.name}.")

        line_total = round(med.selling_price * item.quantity, 2)
        subtotal += line_total
        prepared_items.append((med, batch, item.quantity, med.selling_price, line_total))

    discount_amt = round(subtotal * (data.discount_pct / 100.0), 2)
    taxable = subtotal - discount_amt
    tax_amt = round(taxable * (data.tax_pct / 100.0), 2)
    total_amount = round(taxable + tax_amt, 2)

    inv_no = f"INV-{datetime.utcnow().strftime('%Y%m%d%H%M%S')}"
    sale = Sale(
        invoice_number=inv_no,
        cashier_name=user.full_name,
        customer_name=data.customer_name.strip() or "Walk-in Customer",
        subtotal=round(subtotal, 2),
        discount_pct=data.discount_pct,
        tax_pct=data.tax_pct,
        total_amount=total_amount,
        payment_method=data.payment_method,
        status="Completed",
    )
    db.add(sale)
    db.commit()
    db.refresh(sale)

    items_out = []
    for med, batch, qty, uprice, ltotal in prepared_items:
        batch.quantity -= qty
        if batch.quantity == 0:
            batch.status = "Depleted"
        si = SaleItem(
            sale_id=sale.id,
            medicine_id=med.id,
            batch_id=batch.id,
            medicine_name=med.name,
            batch_number=batch.batch_number,
            quantity=qty,
            unit_price=uprice,
            line_total=ltotal,
        )
        db.add(si)
        items_out.append({
            "medicine_name": med.name,
            "batch_number": batch.batch_number,
            "quantity": qty,
            "unit_price": uprice,
            "line_total": ltotal,
        })
    db.commit()

    return {
        "id": sale.id,
        "invoice_number": sale.invoice_number,
        "cashier_name": sale.cashier_name,
        "customer_name": sale.customer_name,
        "subtotal": sale.subtotal,
        "discount_pct": sale.discount_pct,
        "tax_pct": sale.tax_pct,
        "total_amount": sale.total_amount,
        "payment_method": sale.payment_method,
        "status": sale.status,
        "created_at": sale.created_at.isoformat(),
        "items": items_out,
    }


@router.get("/sales")
def list_sales(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    sales = db.query(Sale).order_by(Sale.created_at.desc()).limit(50).all()
    return [
        {
            "id": s.id,
            "invoice_number": s.invoice_number,
            "cashier_name": s.cashier_name,
            "customer_name": s.customer_name,
            "subtotal": s.subtotal,
            "discount_pct": s.discount_pct,
            "tax_pct": s.tax_pct,
            "total_amount": s.total_amount,
            "payment_method": s.payment_method,
            "status": s.status,
            "created_at": s.created_at.isoformat(),
            "items": [
                {
                    "medicine_name": i.medicine_name,
                    "batch_number": i.batch_number,
                    "quantity": i.quantity,
                    "unit_price": i.unit_price,
                    "line_total": i.line_total,
                }
                for i in s.items
            ],
        }
        for s in sales
    ]


# ===================== SP3: MONITOR LOW STOCK & NEAR-EXPIRY =====================
@router.get("/monitoring")
def get_monitoring(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    today = date.today()
    meds = db.query(Medicine).all()
    low_stock = []
    expiry_alerts = []

    for m in meds:
        sm = serialize_medicine(m)
        if sm["is_low_stock"]:
            low_stock.append({
                "medicine_id": m.id,
                "sku": m.sku,
                "name": m.name,
                "generic_name": m.generic_name,
                "current_qty": sm["total_valid_qty"],
                "reorder_threshold": m.reorder_threshold,
                "purchase_price": m.purchase_price,
                "suggested_order_qty": max(m.reorder_threshold * 2 - sm["total_valid_qty"], 20),
            })
        for b in m.batches:
            if b.status == "Active" and b.quantity > 0:
                days = (b.expiry_date - today).days
                if days <= 60:
                    severity = "Expired" if days < 0 else ("Critical (<=30d)" if days <= 30 else "Near Expiry (<=60d)")
                    expiry_alerts.append({
                        "batch_id": b.id,
                        "medicine_id": m.id,
                        "medicine_name": m.name,
                        "batch_number": b.batch_number,
                        "quantity": b.quantity,
                        "expiry_date": b.expiry_date.isoformat(),
                        "days_left": days,
                        "severity": severity,
                    })

    expiry_alerts.sort(key=lambda x: x["days_left"])
    return {"low_stock": low_stock, "expiry_alerts": expiry_alerts}


# ===================== SP4: PURCHASE & SUPPLIER ORDERS =====================
@router.get("/suppliers")
def list_suppliers(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    rows = db.query(Supplier).order_by(Supplier.name.asc()).all()
    return [
        {
            "id": s.id, "name": s.name, "contact_person": s.contact_person,
            "phone": s.phone, "email": s.email, "lead_time_hours": s.lead_time_hours, "rating": s.rating,
        }
        for s in rows
    ]


@router.post("/suppliers")
def create_supplier(data: SupplierCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    s = Supplier(**data.model_dump())
    db.add(s)
    db.commit()
    db.refresh(s)
    return {"id": s.id, "name": s.name, "message": "Supplier added."}


@router.get("/purchase-orders")
def list_purchase_orders(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    pos = db.query(PurchaseOrder).order_by(PurchaseOrder.created_at.desc()).all()
    return [
        {
            "id": p.id,
            "po_number": p.po_number,
            "supplier_id": p.supplier_id,
            "supplier_name": p.supplier.name if p.supplier else "",
            "medicine_id": p.medicine_id,
            "medicine_name": p.medicine.name if p.medicine else "",
            "quantity": p.quantity,
            "unit_cost": p.unit_cost,
            "total_cost": p.total_cost,
            "status": p.status,
            "expected_date": p.expected_date.isoformat(),
            "notes": p.notes or "",
            "created_at": p.created_at.isoformat(),
        }
        for p in pos
    ]


@router.post("/purchase-orders")
def create_purchase_order(data: PurchaseOrderCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    po_no = f"PO-{datetime.utcnow().strftime('%Y%m%d%H%M%S')}"
    po = PurchaseOrder(
        po_number=po_no,
        supplier_id=data.supplier_id,
        medicine_id=data.medicine_id,
        quantity=data.quantity,
        unit_cost=data.unit_cost,
        total_cost=round(data.quantity * data.unit_cost, 2),
        status="Pending",
        expected_date=data.expected_date,
        notes=data.notes.strip(),
    )
    db.add(po)
    db.commit()
    db.refresh(po)
    return {"id": po.id, "po_number": po.po_number, "message": "Purchase Order created and sent to supplier."}


@router.patch("/purchase-orders/{po_id}/receive")
def receive_shipment(po_id: int, data: ReceiveShipmentInput, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    po = db.query(PurchaseOrder).filter(PurchaseOrder.id == po_id).first()
    if not po:
        raise HTTPException(status_code=404, detail="Purchase Order not found.")

    if not data.valid:
        po.status = "Defective Claim"
        po.notes = f"Defective shipment returned: {data.notes or 'Quality/Expiry issue'}"
        db.commit()
        return {"message": "Defective claim logged. Awaiting replacement shipment.", "status": po.status}

    batch_no = (data.batch_number or f"BAT-{datetime.utcnow().strftime('%m%d%H%M')}").strip()
    exp_date = data.expiry_date or (date.today() + timedelta(days=365))
    new_batch = MedicineBatch(
        medicine_id=po.medicine_id,
        batch_number=batch_no,
        quantity=po.quantity,
        expiry_date=exp_date,
        status="Active",
    )
    db.add(new_batch)
    po.status = "Replenished"
    po.notes = f"Received & verified (Batch {batch_no})"
    db.commit()
    return {"message": f"Stock replenished with batch {batch_no}.", "status": po.status}


@router.patch("/purchase-orders/{po_id}/followup")
def followup_po(po_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    po = db.query(PurchaseOrder).filter(PurchaseOrder.id == po_id).first()
    if not po:
        raise HTTPException(status_code=404, detail="Purchase Order not found.")
    po.status = "Overdue"
    po.notes = f"Supplier follow-up sent on {date.today().isoformat()}"
    db.commit()
    return {"message": "Overdue follow-up logged with supplier.", "status": po.status}


# ===================== SP5: GENERATE BUSINESS REPORTS =====================
@router.get("/reports")
def generate_report(
    report_type: str = Query("sales", description="sales | purchases | inventory | expiry"),
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    today = date.today()
    sd = start_date or (today - timedelta(days=30))
    ed = end_date or today

    if report_type == "sales":
        rows = (
            db.query(Sale)
            .filter(Sale.created_at >= datetime.combine(sd, datetime.min.time()), Sale.created_at <= datetime.combine(ed, datetime.max.time()))
            .order_by(Sale.created_at.desc())
            .all()
        )
        data = [
            {
                "Invoice": s.invoice_number,
                "Date": s.created_at.strftime("%Y-%m-%d %H:%M"),
                "Customer": s.customer_name,
                "Cashier": s.cashier_name,
                "Payment": s.payment_method,
                "Total (PKR)": s.total_amount,
                "Status": s.status,
            }
            for s in rows
        ]
        summary = {"Total Records": len(data), "Total Sales (PKR)": round(sum(s.total_amount for s in rows), 2)}
    elif report_type == "purchases":
        rows = (
            db.query(PurchaseOrder)
            .filter(PurchaseOrder.created_at >= datetime.combine(sd, datetime.min.time()), PurchaseOrder.created_at <= datetime.combine(ed, datetime.max.time()))
            .order_by(PurchaseOrder.created_at.desc())
            .all()
        )
        data = [
            {
                "PO Number": p.po_number,
                "Supplier": p.supplier.name if p.supplier else "",
                "Medicine": p.medicine.name if p.medicine else "",
                "Qty": p.quantity,
                "Total Cost (PKR)": p.total_cost,
                "Expected Date": p.expected_date.isoformat(),
                "Status": p.status,
            }
            for p in rows
        ]
        summary = {"Total POs": len(data), "Total Spend (PKR)": round(sum(p.total_cost for p in rows), 2)}
    elif report_type == "expiry":
        meds = db.query(Medicine).all()
        data = []
        for m in meds:
            for b in m.batches:
                if b.quantity > 0:
                    days = (b.expiry_date - today).days
                    data.append({
                        "SKU": m.sku,
                        "Medicine": m.name,
                        "Batch": b.batch_number,
                        "Qty": b.quantity,
                        "Expiry Date": b.expiry_date.isoformat(),
                        "Days Left": days,
                        "Status": b.status,
                    })
        data.sort(key=lambda x: x["Days Left"])
        summary = {"Total Batches": len(data), "Expired / <=60d": sum(1 for d in data if d["Days Left"] <= 60)}
    else:  # inventory
        meds = db.query(Medicine).order_by(Medicine.name.asc()).all()
        data = []
        total_val = 0.0
        for m in meds:
            sm = serialize_medicine(m)
            val = round(sm["total_valid_qty"] * m.selling_price, 2)
            total_val += val
            data.append({
                "SKU": m.sku,
                "Medicine": m.name,
                "Generic": m.generic_name,
                "Valid Stock": sm["total_valid_qty"],
                "Reorder Limit": m.reorder_threshold,
                "Unit Price (PKR)": m.selling_price,
                "Stock Value (PKR)": val,
            })
        summary = {"Total SKUs": len(data), "Total Stock Value (PKR)": round(total_val, 2)}

    return {
        "report_type": report_type,
        "start_date": sd.isoformat(),
        "end_date": ed.isoformat(),
        "empty": len(data) == 0,
        "summary": summary,
        "rows": data,
    }
