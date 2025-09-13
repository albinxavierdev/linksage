'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { Link, Loader2 } from 'lucide-react';

import { addLink, type AddLinkState } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending} className="w-full">
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Saving...
        </>
      ) : (
        'Save Link'
      )}
    </Button>
  );
}

export function AddLinkForm() {
  const initialState: AddLinkState = { message: null, error: null };
  const [state, dispatch] = useActionState(addLink, initialState);

  return (
    <form action={dispatch}>
      <Card>
        <CardHeader>
          <div className="relative">
            <Link className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="url"
              name="url"
              type="url"
              placeholder="https://example.com"
              required
              className="pl-10"
              aria-label="URL to save"
            />
          </div>
           {state.error && (
            <p className="text-sm text-destructive mt-2">{state.error}</p>
          )}
        </CardHeader>
        <CardContent>
          
        </CardContent>
        <CardFooter>
          <SubmitButton />
        </CardFooter>
      </Card>
    </form>
  );
}
