/* SPACE-31: the PUBLIC half of the key that signs the stands' tickets (its private half lives only in Vercel, env SPACE_TICKET_KEY).
   The stand trusts a ticket only if this key proves its signature. The checks swap this file for a test key of their own (tools/space-licence/). */
export const LIC_PUB=Object.freeze({"kty":"EC","crv":"P-256","x":"1ssseyGPlCDuHvmrG3ieigXwZTuwT4sXMJCY2zhOmXk","y":"gB08iOpGc6of9DbZn_5x_gz7qih2cr4kWpq2V2_hjzU"});
