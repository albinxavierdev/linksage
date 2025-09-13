import { formatDistanceToNow } from 'date-fns';
import { ExternalLink, Tag } from 'lucide-react';

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface LinkCardProps {
  link: {
    id: string;
    url: string;
    title: string;
    description: string | null;
    createdAt: Date;
    tags: string[];
  }
}

export function LinkCard({ link }: LinkCardProps) {
  return (
    <Card className="flex flex-col h-full hover:shadow-md transition-shadow duration-300">
      <CardHeader>
        <CardTitle className="text-lg font-headline">{link.title}</CardTitle>
        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm text-muted-foreground hover:text-primary transition-colors flex items-center gap-1 group"
        >
          <span className="truncate max-w-full">{link.url}</span>
          <ExternalLink className="h-3 w-3 flex-shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </a>
      </CardHeader>
      <CardContent className="flex-grow">
        <CardDescription>{link.description}</CardDescription>
      </CardContent>
      <CardFooter className="flex flex-col items-start gap-4">
        {link.tags && link.tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <Tag className="h-4 w-4 text-muted-foreground mt-0.5" />
            {link.tags.map((tag: string) => (
              <Badge key={tag} variant="secondary" className="font-normal">
                {tag}
              </Badge>
            ))}
          </div>
        )}
        <p className="text-xs text-muted-foreground w-full text-right">
          Saved {formatDistanceToNow(new Date(link.createdAt), { addSuffix: true })}
        </p>
      </CardFooter>
    </Card>
  );
}
