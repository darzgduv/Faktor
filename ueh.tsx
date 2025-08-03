"use client";

import React from 'react';
import { useCollection } from 'react-firebase-hooks/firestore';
import { collection, query, where } from 'firebase/firestore';
import { useAuthState } from 'react-firebase-hooks/auth';
import { db, auth } from '@/lib/firebase';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Loader2, MessageSquare } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function ChatPage() {
  const [currentUser] = useAuthState(auth);

  // Query for all users except the current one
  const usersQuery = currentUser ? query(collection(db, 'users'), where('uid', '!=', currentUser.uid)) : null;
  const [usersSnapshot, loading, error] = useCollection(usersQuery);

  const users = usersSnapshot?.docs.map(doc => ({ id: doc.id, ...doc.data() })) || [];

  return (
    <div>
      <h1 className="text-3xl font-bold font-headline mb-6">الرسائل</h1>
      <Card>
        <CardHeader>
          <CardTitle>بدء محادثة جديدة</CardTitle>
          <CardDescription>اختر مستخدمًا من القائمة لبدء الدردشة معه.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading && <div className="flex justify-center items-center py-8"><Loader2 className="h-8 w-8 animate-spin" /></div>}
          {error && <p className="text-destructive text-center">حدث خطأ: {error.message}</p>}
          {!loading && !error && users.length === 0 && <p className="text-muted-foreground text-center py-8">لا يوجد مستخدمون آخرون للدردشة معهم.</p>}
          {!loading && !error && (
            <div className="space-y-4">
              {users.map((user: any) => (
                <Link href={`/chat/${user.uid}`} key={user.uid} className="block">
                  <div className="flex items-center justify-between p-3 rounded-lg hover:bg-muted transition-colors">
                    <div className="flex items-center gap-4">
                      <Avatar>
                        <AvatarImage src={user.avatar} data-ai-hint="user avatar" />
                        <AvatarFallback>{user.name?.charAt(0) || 'U'}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-semibold">{user.name}</p>
                        <p className="text-sm text-muted-foreground">{user.email}</p>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon">
                      <MessageSquare className="h-5 w-5 text-primary" />
                    </Button>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}