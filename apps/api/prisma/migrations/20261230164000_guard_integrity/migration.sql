-- ERD 3.2. Kunci induk sebelum memeriksa baris bersaudara.
ALTER TABLE orders ADD CONSTRAINT ck_order_state CHECK (
  state IN ('DRAFT','HELD','SUBMITTED','AWAITING_TOTAL','AWAITING_PAYMENT',
  'PAID','PREPARING','DISPATCHED','READY_PICKUP','COMPLETED','CANCELLED')
);
ALTER TABLE price_values ADD CONSTRAINT ck_sale_price_positive CHECK (amount > 0);
ALTER TABLE credit_allocations ADD CONSTRAINT ck_credit_status CHECK (status IN ('HELD','USED','RELEASED'));

CREATE TRIGGER price_set_draft BEFORE INSERT ON price_sets FOR EACH ROW
BEGIN
  IF NEW.status = 'CURRENT' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Susun lima harga sebelum publikasi';
  END IF;
END;

CREATE TRIGGER price_set_publish BEFORE UPDATE ON price_sets FOR EACH ROW
BEGIN
  DECLARE prices INT;
  IF NEW.status='CURRENT' THEN
    SELECT COUNT(*) INTO prices FROM price_values WHERE price_set_id=OLD.id AND amount>0 FOR UPDATE;
    IF prices<>5 THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Lima harga wajib lengkap';
    END IF;
  END IF;
END;

CREATE TRIGGER credit_once BEFORE INSERT ON credit_events FOR EACH ROW
BEGIN
  DECLARE nominal DECIMAL(30,0);
  DECLARE issued INT;
  SELECT amount INTO nominal FROM credit_lots WHERE id=NEW.lot_id FOR UPDATE;
  IF NEW.kind='ISSUED' THEN
    SELECT COUNT(*) INTO issued FROM credit_events WHERE lot_id=NEW.lot_id AND kind='ISSUED' LOCK IN SHARE MODE;
    IF issued>0 OR NEW.delta_right<>nominal OR NEW.delta_used<>0 OR NEW.delta_held<>0 THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Penerbitan voucher tidak sesuai lot atau berulang';
    END IF;
  END IF;
END;

CREATE TRIGGER price_freeze_update BEFORE UPDATE ON price_values FOR EACH ROW
BEGIN
  DECLARE phase VARCHAR(48);
  SELECT status INTO phase FROM price_sets WHERE id=OLD.price_set_id FOR UPDATE;
  IF phase='CURRENT' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Terbitkan revisi untuk mengubah harga aktif';
  END IF;
END;

CREATE TRIGGER price_freeze_delete BEFORE DELETE ON price_values FOR EACH ROW
BEGIN
  DECLARE phase VARCHAR(48);
  SELECT status INTO phase FROM price_sets WHERE id=OLD.price_set_id FOR UPDATE;
  IF phase='CURRENT' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Terbitkan revisi untuk mengubah harga aktif';
  END IF;
END;

CREATE TRIGGER placement_guard_insert BEFORE INSERT ON placements FOR EACH ROW
BEGIN
  DECLARE parent_id BIGINT;
  DECLARE overlaps_count INT;
  SELECT id INTO parent_id FROM members WHERE id=NEW.member_id FOR UPDATE;
  SELECT COUNT(*) INTO overlaps_count FROM placements
    WHERE member_id=NEW.member_id 
    AND (NEW.ends_at IS NULL OR starts_at < NEW.ends_at)
    AND (ends_at IS NULL OR ends_at > NEW.starts_at) LOCK IN SHARE MODE;
  IF overlaps_count>0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Periode penempatan bertumpuk';
  END IF;
END;

CREATE TRIGGER allocation_guard_insert BEFORE INSERT ON credit_allocations FOR EACH ROW
BEGIN
  DECLARE branch_key BIGINT;
  DECLARE entitled, spent, due, booked DECIMAL(30,0);
  DECLARE phase VARCHAR(48);
  SELECT branch_id,amount,state INTO branch_key,entitled,phase FROM credit_lots WHERE id=NEW.lot_id FOR UPDATE;
  SELECT o.subtotal-o.discount+o.shipping INTO due FROM orders o
    JOIN parties p ON p.id=o.buyer_id AND p.kind='BRANCH' AND p.branch_id=branch_key
    JOIN parties seller ON seller.id=o.seller_id AND seller.kind='CENTRAL'
    WHERE o.id=NEW.restock_id AND o.channel='RESTOCK' AND o.tier='BRANCH' AND o.state<>'CANCELLED' FOR UPDATE;
  IF NEW.status<>'RELEASED' THEN
    SELECT COALESCE(SUM(amount),0) INTO spent FROM credit_allocations
      WHERE lot_id=NEW.lot_id AND restock_id<>NEW.restock_id AND status IN ('HELD','USED') LOCK IN SHARE MODE;
    SELECT COALESCE(SUM(amount),0) INTO booked FROM credit_allocations
      WHERE restock_id=NEW.restock_id AND lot_id<>NEW.lot_id AND status IN ('HELD','USED') LOCK IN SHARE MODE;
    IF due IS NULL OR entitled IS NULL OR phase IN ('VOID','REVOKED','CANCELLED') OR
       spent+NEW.amount>entitled OR booked+NEW.amount>due THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Tujuan atau nominal alokasi voucher tidak sah';
    END IF;
  END IF;
END;

CREATE TRIGGER placement_guard_update BEFORE UPDATE ON placements FOR EACH ROW
BEGIN
  DECLARE parent_id BIGINT;
  DECLARE overlaps_count INT;
  SELECT id INTO parent_id FROM members WHERE id=NEW.member_id FOR UPDATE;
  SELECT COUNT(*) INTO overlaps_count FROM placements
    WHERE member_id=NEW.member_id AND id<>OLD.id
    AND (NEW.ends_at IS NULL OR starts_at < NEW.ends_at)
    AND (ends_at IS NULL OR ends_at > NEW.starts_at) LOCK IN SHARE MODE;
  IF overlaps_count>0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Periode penempatan bertumpuk';
  END IF;
END;

CREATE TRIGGER allocation_guard_update BEFORE UPDATE ON credit_allocations FOR EACH ROW
BEGIN
  DECLARE branch_key BIGINT;
  DECLARE entitled, spent, due, booked DECIMAL(30,0);
  DECLARE phase VARCHAR(48);
  SELECT branch_id,amount,state INTO branch_key,entitled,phase FROM credit_lots WHERE id=NEW.lot_id FOR UPDATE;
  SELECT o.subtotal-o.discount+o.shipping INTO due FROM orders o
    JOIN parties p ON p.id=o.buyer_id AND p.kind='BRANCH' AND p.branch_id=branch_key
    JOIN parties seller ON seller.id=o.seller_id AND seller.kind='CENTRAL'
    WHERE o.id=NEW.restock_id AND o.channel='RESTOCK' AND o.tier='BRANCH' AND o.state<>'CANCELLED' FOR UPDATE;
  IF NEW.status<>'RELEASED' THEN
    SELECT COALESCE(SUM(amount),0) INTO spent FROM credit_allocations
      WHERE lot_id=NEW.lot_id AND restock_id<>NEW.restock_id AND status IN ('HELD','USED') LOCK IN SHARE MODE;
    SELECT COALESCE(SUM(amount),0) INTO booked FROM credit_allocations
      WHERE restock_id=NEW.restock_id AND lot_id<>NEW.lot_id AND status IN ('HELD','USED') LOCK IN SHARE MODE;
    IF due IS NULL OR entitled IS NULL OR phase IN ('VOID','REVOKED','CANCELLED') OR
       spent+NEW.amount>entitled OR booked+NEW.amount>due THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Tujuan atau nominal alokasi voucher tidak sah';
    END IF;
  END IF;
  IF NEW.lot_id<>OLD.lot_id OR NEW.restock_id<>OLD.restock_id THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Referensi alokasi tetap';
  END IF;
END;

