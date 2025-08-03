"use client"

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import Link from "next/link"
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '@/lib/firebase';
import { signOut } from "firebase/auth";
import { useRouter } from "next/navigation";
import { Menu, MessageSquare, Flag } from "lucide-react";


export function SupportNav() {
  const supportEmail = "ssd200620062006mm@gmail.com";
  return (
     <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative h-8 w-8 rounded-full">
            <Menu className="h-6 w-6 text-primary" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" align="end" forceMount>
         <DropdownMenuLabel>الدعم والمساعدة</DropdownMenuLabel>
         <DropdownMenuSeparator />
          <a href={`mailto:${supportEmail}`}>
            <DropdownMenuItem>
                <MessageSquare className="me-2 h-4 w-4" />
                <span>تحدث مع خدمة العملاء</span>
            </DropdownMenuItem>
          </a>
          <a href={`mailto:${supportEmail}`}>
            <DropdownMenuItem>
                <Flag className="me-2 h-4 w-4" />
                <span>إبلاغ</span>
            </DropdownMenuItem>
          </a>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function UserNav() {
  const [user] = useAuthState(auth);
  const router = useRouter();

  const handleSignOut = async () => {
    await signOut(auth);
    router.push('/login');
  }

  if (!user) {
    return null;
  }

  const getInitials = (name: string | null | undefined) => {
    if (!name) return "U";
    const names = name.split(' ');
    if (names.length > 1) {
        return names[0][0] + names[names.length - 1][0];
    }
    return name[0];
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative h-8 w-8 rounded-full">
          <Avatar className="h-8 w-8">
            <AvatarImage src={user.photoURL ?? ''} alt={user.displayName ?? 'User'} data-ai-hint="user avatar" />
            <AvatarFallback>{getInitials(user.displayName ?? user.email)}</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" align="end" forceMount>
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1 text-right">
            <p className="text-sm font-medium leading-none font-headline">{user.displayName ?? 'مستخدم جديد'}</p>
            <p className="text-xs leading-none text-muted-foreground">
              {user.email}
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem>
            الملف الشخصي
          </DropdownMenuItem>
          <DropdownMenuItem>
            الإعدادات
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleSignOut}>
          تسجيل الخروج
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}