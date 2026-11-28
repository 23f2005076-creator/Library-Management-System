import {
  BookOpen,
  RotateCcw,
  Clock,
  AlertTriangle,
  BookmarkCheck,
  XCircle,
  FileEdit,
  Archive,
  IndianRupee,
  Bell,
  MessageSquareText,
  ClipboardCheck,
  ClipboardList,
} from "lucide-react";

// Maps a notification's title (set server-side - see the notify_user call
// sites in borrow_service/reservation_service/book_service) to an icon,
// accent color, and the existing route it's about. Matched by substring so
// this stays resilient to minor wording differences without needing a new
// "type" column or a bespoke routing framework.
const RULES = [
  { match: /borrowed/i, icon: BookOpen, color: "text-indigo-600", to: "/member/my-books" },
  { match: /returned/i, icon: RotateCcw, color: "text-emerald-600", to: "/member/borrow-history" },
  { match: /due soon/i, icon: Clock, color: "text-amber-600", to: "/member/borrow-history" },
  { match: /overdue/i, icon: AlertTriangle, color: "text-rose-600", to: "/member/borrow-history" },
  { match: /fine/i, icon: IndianRupee, color: "text-rose-600", to: "/member/fines" },
  { match: /reservation (created|approved)|reserved book available/i, icon: BookmarkCheck, color: "text-emerald-600", to: "/member/reservations" },
  { match: /reservation (rejected|cancelled)/i, icon: XCircle, color: "text-slate-500", to: "/member/reservations" },
  { match: /e-?book updated/i, icon: FileEdit, color: "text-indigo-600", to: "/member/my-books" },
  { match: /e-?book removed/i, icon: FileEdit, color: "text-slate-500", to: "/member/my-books" },
  { match: /archived|removed from the active/i, icon: Archive, color: "text-slate-500", to: "/member/my-books" },
  { match: /lost|damaged/i, icon: AlertTriangle, color: "text-rose-600", to: "/member/fines" },
  { match: /new contact message/i, icon: MessageSquareText, color: "text-indigo-600", to: "/admin/messages" },
  { match: /new borrow request/i, icon: ClipboardCheck, color: "text-purple-600", to: "/librarian/issue-books" },
  { match: /new return request/i, icon: ClipboardList, color: "text-purple-600", to: "/librarian/return-books" },
  { match: /borrow request (submitted|approved|rejected)/i, icon: ClipboardCheck, color: "text-indigo-600", to: "/member/borrow-history" },
  { match: /return request (submitted|declined)/i, icon: ClipboardList, color: "text-indigo-600", to: "/member/borrow-history" },
];

export function getNotificationMeta(title) {
  const rule = RULES.find((r) => r.match.test(title || ""));

  return {
    icon: rule?.icon || Bell,
    color: rule?.color || "text-slate-500",
    to: rule?.to || null,
  };
}

export function formatRelativeTime(isoDate) {
  const then = new Date(isoDate).getTime();
  const diffSeconds = Math.max(0, Math.round((Date.now() - then) / 1000));

  if (diffSeconds < 60) return "just now";

  const diffMinutes = Math.round(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes} minute${diffMinutes === 1 ? "" : "s"} ago`;

  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? "" : "s"} ago`;

  const diffDays = Math.round(diffHours / 24);
  if (diffDays < 7) return `${diffDays} day${diffDays === 1 ? "" : "s"} ago`;

  return new Date(isoDate).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
