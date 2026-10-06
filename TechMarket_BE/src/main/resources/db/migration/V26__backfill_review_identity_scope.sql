-- Keep this backfill for databases where V24 was already applied before
-- historical shop reviews could be classified by their listing scope.
UPDATE reviews r
SET target_scope = 'SHOP'
FROM listings l
WHERE r.listing_id = l.id
  AND l.listing_scope = 'SHOP'
  AND r.target_scope <> 'SHOP';
