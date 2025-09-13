import { AddLinkForm } from './add-link-form';

export default function AddLinkPage() {
  return (
    <div className="container px-4 md:px-6 py-8 md:py-12">
      <div className="max-w-xl mx-auto">
        <div className="text-center">
          <h1 className="font-headline text-3xl font-bold tracking-tighter sm:text-4xl">
            Add a New Link
          </h1>
          <p className="mt-4 text-muted-foreground">
            Paste a URL below to save it. We'll automatically fetch its details and generate relevant tags.
          </p>
        </div>

        <div className="mt-8">
          <AddLinkForm />
        </div>
      </div>
    </div>
  );
}
