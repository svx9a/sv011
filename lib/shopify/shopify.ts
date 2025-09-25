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
            images(first: 5) { edges { node { url altText thumbhash } } }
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
        images(first: 10) { edges { node { url altText thumbhash } } }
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
              images(first: 5) { edges { node { url altText thumbhash } } }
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
                      edges { node { url altText thumbhash } }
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