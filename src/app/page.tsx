import { searchLinks } from '@/app/actions';
import { LinkCard } from '@/components/link-card';
import { SearchForm } from '@/components/search-form';

export default async function Page({
  searchParams,
}: {
  searchParams?: { q?: string };
}) {
  const query = searchParams?.q || '';
  // Since there is no database, we only search if there is a query.
  const links = query ? await searchLinks(query) : [];

  return (
    <div className="container px-4 md:px-6 py-8 md:py-12">
      <div className="max-w-2xl mx-auto text-center">
        <h1 className="font-headline text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">
          Your Intelligent Link Library
        </h1>
        <p className="mt-4 text-muted-foreground md:text-xl">
          Save, tag, and find your links with the power of AI.
        </p>
        <SearchForm initialQuery={query} />
      </div>

      {/* The link display has been removed as there is no database to store links. */}
      {query && links.length === 0 && (
         <div className="mt-12 text-center py-16 rounded-lg bg-card border shadow-sm">
            <h3 className="font-semibold text-lg">
              No Links Found
            </h3>
            <p className="mt-2 text-muted-foreground">
              Try a different search term.
            </p>
          </div>
      )}
    </div>
  );
}
