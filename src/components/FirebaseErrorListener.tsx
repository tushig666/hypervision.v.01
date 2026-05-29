
'use client';

import { useEffect } from 'react';
import { errorEmitter } from '@/firebase/error-emitter';
import { useToast } from '@/hooks/use-toast';

export function FirebaseErrorListener() {
  const { toast } = useToast();

  useEffect(() => {
    const handler = (error: any) => {
      toast({
        variant: 'destructive',
        title: 'Security Rule Violation',
        description: error.message,
      });
    };

    errorEmitter.on('permission-error', handler);
    return () => errorEmitter.off('permission-error', handler);
  }, [toast]);

  return null;
}
