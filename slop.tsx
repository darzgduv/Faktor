"use client";

import React, { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuthState } from 'react-firebase-hooks/auth';
import { useCollection, useDocumentData } from 'react-firebase-hooks/firestore';
import { collection, query, orderBy, addDoc, serverTimestamp, doc, where } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ArrowLeft, Loader2, Send } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export default function ChatConversationPage() {
  const params = useParams();
  const router = useRouter();
  const chatId = params.chatId as string;
  const [currentUser] = useAuthState(auth);
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef<null | HTMLDivElement>(null);

  // The chatId from the URL is the other user's UID.
  const [recipientData, recipientLoading] = useDocumentData(chatId ? doc(db, 'users', chatId) : null);

  const getChatRoomId = (uid1: string, uid2: string) => {
    return [uid1, uid2].sort().join('_');
  };

  const chatRoomId = currentUser ? getChatRoomId(currentUser.uid, chatId) : null;

  const messagesQuery = chatRoomId ? query(
    collection(db, 'chats', chatRoomId, 'messages'),
    orderBy('timestamp', 'asc')
  ) : null;

  const [messagesSnapshot, messagesLoading] = useCollection(messagesQuery);
  const messages = messagesSnapshot?.docs.map(doc => ({ id: doc.id, ...doc.data() })) || [];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !currentUser || !chatRoomId) return;

    try {
      await addDoc(collection(db, 'chats', chatRoomId, 'messages'), {
        text: newMessage,
        senderId: currentUser.uid,
        receiverId: chatId,
        timestamp: serverTimestamp(),
      });
      setNewMessage('');
    } catch (error) {
      console.error("Error sending message:", error);
    }
  };

  const loading = recipientLoading || messagesLoading;

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      <Card className="flex-1 flex flex-col">
        <CardHeader className="flex flex-row items-center gap-4 p-4 border-b">
          <Button variant="ghost" size="icon" onClick={() => router.push('/chat')}>
            <ArrowLeft />
          </Button>
          {recipientLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : (
            <>
              <Avatar>
                <AvatarImage src={recipientData?.avatar} data-ai-hint="user avatar" />
                <AvatarFallback>{recipientData?.name?.charAt(0) || 'U'}</AvatarFallback>
              </Avatar>
              <h2 className="text-lg font-semibold">{recipientData?.name}</h2>
            </>
          )}
        </CardHeader>

        <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
          {loading && <div className="flex justify-center items-center h-full"><Loader2 className="h-8 w-8 animate-spin" /></div>}
          {!loading && messages.length === 0 && (
            <div className="flex justify-center items-center h-full">
              <p className="text-muted-foreground">لا توجد رسائل بعد. ابدأ المحادثة!</p>
            </div>
          )}
          {!loading && messages.map(msg => (
            <div
              key={msg.id}
              className={cn(
                "flex items-end gap-2 max-w-xs",
                msg.senderId === currentUser?.uid ? 'ms-auto flex-row-reverse' : 'me-auto'
              )}
            >
              <Avatar className="h-8 w-8">
                <AvatarImage src={msg.senderId === currentUser?.uid ? currentUser?.photoURL : recipientData?.avatar} data-ai-hint="user avatar" />
                <AvatarFallback>{msg.senderId === currentUser?.uid ? currentUser?.displayName?.charAt(0) : recipientData?.name?.charAt(0)}</AvatarFallback>
              </Avatar>
              <div
                className={cn(
                  "p-3 rounded-lg",
                  msg.senderId === currentUser?.uid ? 'bg-primary text-primary-foreground rounded-br-none' : 'bg-muted rounded-bl-none'
                )}
              >
                <p>{msg.text}</p>
              </div>
            </div>
          ))}
           <div ref={messagesEndRef} />
        </CardContent>

        <div className="p-4 border-t">
          <form onSubmit={handleSendMessage} className="flex items-center gap-2">
            <Input
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="اكتب رسالتك..."
              autoComplete="off"
              disabled={loading}
            />
            <Button type="submit" size="icon" disabled={!newMessage.trim() || loading}>
              <Send className="h-5 w-5" />
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
}