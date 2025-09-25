import { DEFAULT_PAGE_SIZE, DEFAULT_SORT_KEY } from './constants';
import { mapSortKeys } from './utils';
import type { ShopifyProduct, ShopifyCollection, ShopifyCart, ProductSortKey, ProductCollectionSortKey } from './types';

// Mock collections for local development
const mockCollections: ShopifyCollection[] = [
  {
    id: 'mock-collection-1',
    handle: 'featured',
    title: 'Featured Products',
    description: 'Our most popular items'
    // removed: updatedAt: new Date().toISOString()
  },
  {
    id: 'mock-collection-2', 
    handle: 'new-arrivals',
    title: 'New Arrivals',
    description: 'Latest products in our store'
    // removed: updatedAt: new Date().toISOString()
  }
];

// GraphQL fetch function
async function shopifyFetch<T>({
  query,
  variables = {},
}: {
  query: string;
  variables?: Record<string, any>;
}): Promise<{ data: T }> {
  const endpoint = `https://${process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN}/api/2024-01/graphql.json`;
  const token = process.env.NEXT_PUBLIC_SHOPIFY_STOREFRONT_ACCESS_TOKEN;

  if (!process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN || !token) {
    throw new Error('Shopify configuration missing');
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Storefront-Access-Token': token,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) {
    throw new Error(`Shopify API error: ${response.status}`);
  }

  const result = await response.json();
  
  if (result.errors) {
    throw new Error(`GraphQL errors: ${JSON.stringify(result.errors)}`);
  }

  return result;
}

// Missing function that's causing the error
export async function getShopifyCollections(): Promise<ShopifyCollection[]> {
  // Return mock data since Shopify keys are commented out
  return mockCollections;
}

// Cart functions (placeholders)
export async function createCart(): Promise<any> {
  return { id: 'mock-cart', lines: [] };
}

export async function addCartLines(): Promise<any> {
  return { id: 'mock-cart', lines: [] };
}

export async function updateCartLines(): Promise<any> {
  return { id: 'mock-cart', lines: [] };
}

export async function removeCartLines(): Promise<any> {
  return { id: 'mock-cart', lines: [] };
}

// In getProducts
export async function getProducts({
  first = DEFAULT_PAGE_SIZE,
  sortKey = DEFAULT_SORT_KEY,
  reverse = false,
}: {
  first?: number;
  sortKey?: ProductSortKey;
  reverse?: boolean;
} = {}): Promise<ShopifyProduct[]> {
  const { sortKey: mappedSortKey, reverse: mappedReverse } = mapSortKeys(sortKey, 'product');
  const query = `
    query getProducts($first: Int!, $sortKey: ProductSortKeys!, $reverse: Boolean) {
      products(first: $first, sortKey: $sortKey, reverse: $reverse) {
        edges {
          node {
            id
            title
            handle
            description
            images(first: 5) { edges { node { url altText } } }
            priceRange { minVariantPrice { amount currencyCode } }
          }
        }
      }
    }
  `;
  const { data } = await shopifyFetch<{ products: { edges: Array<{ node: ShopifyProduct }> } }>({
    query,
    variables: { first: Math.min(first, 250), sortKey: mappedSortKey, reverse: mappedReverse },
  });
  return data.products.edges.map(edge => edge.node);
}

// In getProduct
export async function getProduct(handle: string): Promise<ShopifyProduct | null> {
  const query = `
    query getProduct($handle: String!) {
      product(handle: $handle) {
        id
        title
        handle
        description
        images(first: 10) { edges { node { url altText } } }
        priceRange { minVariantPrice { amount currencyCode } }
        variants(first: 10) {
          edges {
            node {
              id
              title
              price { amount currencyCode }
              availableForSale
              selectedOptions { name value }
            }
          }
        }
      }
    }
  `;
  const { data } = await shopifyFetch<{ product: ShopifyProduct | null }>({
    query,
    variables: { handle },
  });
  return data.product;
}

// In getCollectionProducts (partial update)
export async function getCollectionProducts({
  collection,
  limit = DEFAULT_PAGE_SIZE,
  sortKey = DEFAULT_SORT_KEY,
  reverse = false,
}: {
  collection: string;
  limit?: number;
  sortKey?: ProductCollectionSortKey;
  reverse?: boolean;
}): Promise<ShopifyProduct[]> {
  const { sortKey: mappedSortKey, reverse: mappedReverse } = mapSortKeys(sortKey, 'collection');
  const query = `
    query getCollectionProducts($handle: String!, $first: Int!, $sortKey: ProductCollectionSortKeys!, $reverse: Boolean) {
      collection(handle: $handle) {
        products(first: $first, sortKey: $sortKey, reverse: $reverse) {
          edges {
            node {
              id
              title
              handle
              description
              images(first: 5) { edges { node { url altText } } }
              priceRange { minVariantPrice { amount currencyCode } }
              variants(first: 10) {
                edges { node { id title price { amount currencyCode } availableForSale } }
              }
            }
          }
        }
      }
    }
  `;
  const { data } = await shopifyFetch<{ collection: { products: { edges: Array<{ node: ShopifyProduct }> } } | null }>({
    query,
    variables: { handle: collection, first: Math.min(limit, 250), sortKey: mappedSortKey, reverse: mappedReverse },
  });
  if (!data.collection) return [];
  return data.collection.products.edges.map(edge => edge.node);
}

// In getCart (partial update for merchandise images)
export async function getCart(cartId: string): Promise<ShopifyCart | null> {
  const query = `
    query getCart($cartId: ID!) {
      cart(id: $cartId) {
        id
        checkoutUrl
        totalQuantity
        cost {
          totalAmount { amount currencyCode }
          subtotalAmount { amount currencyCode }
        }
        lines(first: 100) {
          edges {
            node {
              id
              quantity
              cost {
                totalAmount { amount currencyCode }
              }
              merchandise {
                ... on ProductVariant {
                  id
                  title
                  price { amount currencyCode }
                  product {
                    id
                    title
                    handle
                    images(first: 1) {
                      edges { node { url altText } }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  `;
  const { data } = await shopifyFetch<{ cart: ShopifyCart | null }>({
    query,
    variables: { cartId },
  });
  return data.cart;
}