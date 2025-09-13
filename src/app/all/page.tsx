import { getAllLinks } from '@/app/actions';
import { LinkCard } from '@/components/link-card';

export default async function AllLinksPage() {
  const links = await getAllLinks();

  return (
    <div className="container px-4 md:px-6 py-8 md:py-12">
      <div className="mb-8 text-center">
        <h1 className="font-headline text-3xl font-bold tracking-tighter sm:text-4xl">
          All Saved Links
        </h1>
        <p className="mt-4 text-muted-foreground">
          Browse your entire collection of saved links.
        </p>
      </div>

      {links.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {links.map((link) => (
            <LinkCard key={link.id} link={link} />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 rounded-lg bg-card border shadow-sm">
          <h3 className="font-semibold text-lg">Your Nest is Empty</h3>
          <p className="mt-2 text-muted-foreground">
            You haven't saved any links yet.
          </p>
        </div>
      )}
    </div>
  );
}
