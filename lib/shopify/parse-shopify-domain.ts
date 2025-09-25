export function parseShopifyDomain(input: string): string {
  if (!input || typeof input !== 'string') {
    throw new Error('Invalid input: Shopify domain must be a non-empty string');
  }

  const cleanInput = input.trim();

  const adminUrlMatch = cleanInput.match(/admin\.shopify\.com\/store\/([^/]+)/i);
  if (adminUrlMatch) return `${adminUrlMatch[1]}.myshopify.com`;

  const fullUrlMatch = cleanInput.match(/https?:\/\/([^/]+\.myshopify\.com)/i);
  if (fullUrlMatch) return fullUrlMatch[1];

  if (cleanInput.match(/^[a-zA-Z0-9-]+\.myshopify\.com$/i)) return cleanInput.toLowerCase();

  if (cleanInput.match(/^[a-zA-Z0-9-]+$/)) return `${cleanInput}.myshopify.com`;

  throw new Error(`Invalid Shopify domain: ${input}. Must be a valid store domain or admin URL`);
}