import { HomeSidebar } from '@/components/layout/sidebar/home-sidebar';
import { PageLayout } from '@/components/layout/page-layout';
import { LatestProductCard } from '@/components/products/latest-product-card';
import { Badge } from '@/components/ui/badge';
import { getCollectionProducts, getCollections, getProducts } from '@/lib/shopify';
import { getLabelPosition } from '@/lib/utils';
import { Product, Collection } from '@/lib/shopify/types';

export default async function Home() {
  let collections: Collection[] = [];
  let featuredProducts: Product[] = [];

  try {
    // Fetch collections first
    collections = await getCollections();
  } catch (error) {
    console.error('Error fetching collections:', error);
    collections = [];
  }

  try {
    // Fetch featured products
    if (collections.length > 0) {
      featuredProducts = await getCollectionProducts({ 
        collection: collections[0].handle 
      });
    } else {
      // Fallback to all products if no collections exist
      const allProducts = await getProducts({});
      featuredProducts = allProducts.slice(0, 8);
    }
  } catch (error) {
    console.error('Error fetching featured products:', error);
    featuredProducts = [];
  }

  // Separate the last product from the rest
  const [lastProduct, ...restProducts] = featuredProducts;

  return (
    <PageLayout>
      <div className="contents md:grid md:grid-cols-12 md:gap-6">
        <HomeSidebar collections={collections} />
        
        <main className="flex relative flex-col col-span-8 w-full md:grid md:grid-cols-2 md:gap-4">
          {/* Fixed badge overlay */}
          <div className="fixed top-0 left-0 z-10 w-full pointer-events-none py-4 px-4 md:px-6">
            <div className="max-w-7xl mx-auto">
              <div className="hidden lg:block lg:ml-[33.333333%]"> {/* Offset for sidebar */}
                <Badge variant="outline-secondary" className="bg-white/90 backdrop-blur-sm">
                  Latest Drop
                </Badge>
              </div>
            </div>
          </div>

          {/* Product grid */}
          {featuredProducts.length > 0 ? (
            <>
              {lastProduct && (
                <LatestProductCard 
                  className="col-span-2 mb-4 md:mb-0" 
                  product={lastProduct} 
                  principal 
                />
              )}
              
              {restProducts.length > 0 && (
                <div className="col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {restProducts.map((product: Product, index: number) => (
                    <LatestProductCard
                      className="w-full"
                      key={product.id}
                      product={product}
                      labelPosition={getLabelPosition(index)}
                    />
                  ))}
                </div>
              )}
            </>
          ) : (
            // Empty state when no products are available
            <div className="col-span-2 flex flex-col items-center justify-center py-16 text-center">
              <div className="max-w-md mx-auto">
                <h2 className="text-2xl font-semibold text-gray-900 mb-2">
                  No Products Available
                </h2>
                <p className="text-gray-600">
                  Check back later for our latest products and collections.
                </p>
              </div>
            </div>
          )}
        </main>
      </div>
    </PageLayout>
  );
}