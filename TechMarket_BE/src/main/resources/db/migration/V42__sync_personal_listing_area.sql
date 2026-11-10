UPDATE listings l
SET city = trim(u.ward) || ', ' || trim(u.city)
FROM users u
WHERE l.seller_id = u.id
  AND l.listing_scope = 'PERSONAL'
  AND nullif(trim(u.ward), '') IS NOT NULL
  AND nullif(trim(u.city), '') IS NOT NULL;
