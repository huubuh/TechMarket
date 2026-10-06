-- Listing conversations have an unambiguous shop participant: the listing owner.
UPDATE chat_participants cp
SET identity_scope = 'SHOP'
FROM chat_conversations c
JOIN listings l ON l.id = c.listing_id
WHERE cp.conversation_id = c.id
  AND cp.user_id = l.seller_id
  AND l.listing_scope = 'SHOP'
  AND cp.identity_scope <> 'SHOP';
