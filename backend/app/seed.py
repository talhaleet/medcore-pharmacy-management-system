from datetime import date, timedelta
from sqlalchemy.orm import Session
from .models import User, Medicine, MedicineBatch, Supplier, PurchaseOrder, Sale, SaleItem
from .auth_utils import hash_password


def seed_database(db: Session):
    # 1. Seed default users if none exist
    if db.query(User).count() == 0:
        users = [
            User(full_name="Muhammad Talha", email="admin@pharmacy.com", password_hash=hash_password("admin123"), role="Administrator", phone="0300-1234567"),
            User(full_name="Muhammad Haseeb", email="cashier@pharmacy.com", password_hash=hash_password("cashier123"), role="Cashier", phone="0301-2345678"),
            User(full_name="Abdullah", email="pharmacist@pharmacy.com", password_hash=hash_password("pharma123"), role="Pharmacist", phone="0302-3456789"),
        ]
        db.add_all(users)
        db.commit()

    # 2. Seed medicines & FEFO batches if none exist
    if db.query(Medicine).count() == 0:
        today = date.today()
        meds_data = [
            ("MED-1001", "Panadol 500mg", "Paracetamol", "Analgesic", 28.0, 40.0, 30),
            ("MED-1002", "Calpol 500mg", "Paracetamol", "Analgesic", 25.0, 36.0, 25),
            ("MED-1003", "Augmentin 625mg", "Co-Amoxiclav", "Antibiotic", 320.0, 410.0, 20),
            ("MED-1004", "Amoxil 500mg", "Amoxicillin", "Antibiotic", 180.0, 240.0, 20),
            ("MED-1005", "Brufen 400mg", "Ibuprofen", "Anti-inflammatory", 45.0, 65.0, 25),
            ("MED-1006", "Risek 20mg", "Omeprazole", "Gastro", 190.0, 260.0, 20),
            ("MED-1007", "Flagyl 400mg", "Metronidazole", "Antibiotic", 55.0, 80.0, 25),
            ("MED-1008", "Rigix 10mg", "Cetirizine", "Antihistamine", 95.0, 135.0, 20),
            ("MED-1009", "Glucophage 500mg", "Metformin", "Diabetes", 110.0, 155.0, 30),
            ("MED-1010", "Disprin 300mg", "Aspirin", "Analgesic", 20.0, 32.0, 30),
        ]
        med_objs = []
        for sku, name, generic, cat, p_price, s_price, thresh in meds_data:
            m = Medicine(
                sku=sku, name=name, generic_name=generic, category=cat,
                purchase_price=p_price, selling_price=s_price, reorder_threshold=thresh
            )
            db.add(m)
            med_objs.append(m)
        db.commit()
        for m in med_objs:
            db.refresh(m)

        batches = [
            # Panadol: 2 active FEFO batches
            MedicineBatch(medicine_id=med_objs[0].id, batch_number="PN-26A", quantity=45, expiry_date=today + timedelta(days=95), status="Active"),
            MedicineBatch(medicine_id=med_objs[0].id, batch_number="PN-26B", quantity=80, expiry_date=today + timedelta(days=260), status="Active"),
            # Calpol (generic alternative to Panadol)
            MedicineBatch(medicine_id=med_objs[1].id, batch_number="CP-26A", quantity=60, expiry_date=today + timedelta(days=180), status="Active"),
            # Augmentin: low stock + near expiry!
            MedicineBatch(medicine_id=med_objs[2].id, batch_number="AG-25X", quantity=12, expiry_date=today + timedelta(days=22), status="Active"),
            # Amoxil: expired batch still on shelf (to test quarantine!) + valid batch
            MedicineBatch(medicine_id=med_objs[3].id, batch_number="AM-24E", quantity=8, expiry_date=today - timedelta(days=10), status="Active"),
            MedicineBatch(medicine_id=med_objs[3].id, batch_number="AM-26C", quantity=35, expiry_date=today + timedelta(days=210), status="Active"),
            # Brufen
            MedicineBatch(medicine_id=med_objs[4].id, batch_number="BR-26A", quantity=50, expiry_date=today + timedelta(days=140), status="Active"),
            # Risek: low stock!
            MedicineBatch(medicine_id=med_objs[5].id, batch_number="RS-26A", quantity=10, expiry_date=today + timedelta(days=190), status="Active"),
            # Flagyl: near expiry (45 days)
            MedicineBatch(medicine_id=med_objs[6].id, batch_number="FL-26A", quantity=28, expiry_date=today + timedelta(days=45), status="Active"),
            # Rigix
            MedicineBatch(medicine_id=med_objs[7].id, batch_number="RG-26A", quantity=40, expiry_date=today + timedelta(days=300), status="Active"),
            # Glucophage: low stock!
            MedicineBatch(medicine_id=med_objs[8].id, batch_number="GL-26A", quantity=15, expiry_date=today + timedelta(days=120), status="Active"),
            # Disprin
            MedicineBatch(medicine_id=med_objs[9].id, batch_number="DS-26A", quantity=90, expiry_date=today + timedelta(days=240), status="Active"),
        ]
        db.add_all(batches)
        db.commit()

        # 3. Seed Suppliers & Purchase Orders
        suppliers = [
            Supplier(name="Getz Pharma Distributors", contact_person="Salman Ahmad", phone="042-35811220", email="orders@getzdist.pk", lead_time_hours=12, rating=4.8),
            Supplier(name="GSK Pakistan Supply", contact_person="Ayesha Khan", phone="042-35762211", email="supply@gskpk.com", lead_time_hours=18, rating=4.6),
            Supplier(name="Searle Healthcare Logistics", contact_person="Bilal Tariq", phone="042-35904410", email="logistics@searle.pk", lead_time_hours=24, rating=4.2),
        ]
        db.add_all(suppliers)
        db.commit()
        for s in suppliers:
            db.refresh(s)

        pos = [
            PurchaseOrder(
                po_number="PO-2026-001", supplier_id=suppliers[0].id, medicine_id=med_objs[5].id,
                quantity=50, unit_cost=190.0, total_cost=9500.0, status="Pending",
                expected_date=today + timedelta(days=1), notes="Low stock restock for Risek 20mg"
            ),
            PurchaseOrder(
                po_number="PO-2026-002", supplier_id=suppliers[1].id, medicine_id=med_objs[2].id,
                quantity=40, unit_cost=320.0, total_cost=12800.0, status="Overdue",
                expected_date=today - timedelta(days=1), notes="Urgent Augmentin restock — follow-up required"
            ),
            PurchaseOrder(
                po_number="PO-2026-003", supplier_id=suppliers[2].id, medicine_id=med_objs[0].id,
                quantity=100, unit_cost=28.0, total_cost=2800.0, status="Replenished",
                expected_date=today - timedelta(days=3), notes="Delivered & verified on time"
            ),
        ]
        db.add_all(pos)
        db.commit()

        # 4. Seed 2 initial completed sales for immediate reports/dashboard
        sale1 = Sale(
            invoice_number="INV-2026-1001", cashier_name="Muhammad Haseeb",
            customer_name="Ali Raza", subtotal=530.0, discount_pct=5.0, tax_pct=0.0,
            total_amount=503.5, payment_method="Cash", status="Completed"
        )
        db.add(sale1)
        db.commit()
        db.refresh(sale1)
        db.add_all([
            SaleItem(sale_id=sale1.id, medicine_id=med_objs[0].id, medicine_name="Panadol 500mg", batch_number="PN-26A", quantity=3, unit_price=40.0, line_total=120.0),
            SaleItem(sale_id=sale1.id, medicine_id=med_objs[2].id, medicine_name="Augmentin 625mg", batch_number="AG-25X", quantity=1, unit_price=410.0, line_total=410.0),
        ])
        db.commit()
