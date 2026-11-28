import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { toast } from "react-toastify";
import { Send, MessageSquareText } from "lucide-react";

import Navbar from "../../components/layout/Navbar";
import Footer from "../../components/layout/Footer";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import Select from "../../components/ui/Select";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";

import { useAuth } from "../../hooks/useAuth";
import {
  CONTACT_CATEGORIES,
  categoryLabel,
  sendContactMessage,
  getMyContactMessages,
} from "../../services/contactService";

const SUBJECT_MAX = 200;
const MESSAGE_MAX = 4000;

function MyMessages() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getMyContactMessages()
      .then(setMessages)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="mt-10 space-y-3">
        {[1, 2].map((i) => (
          <div key={i} className="h-16 rounded-xl bg-slate-100 animate-pulse" />
        ))}
      </div>
    );
  }

  if (messages.length === 0) return null;

  return (
    <div className="mt-12">
      <h2 className="text-xl font-bold text-slate-900 mb-4">My Messages</h2>

      <div className="space-y-3">
        {messages.map((m) => (
          <div
            key={m.id}
            className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between gap-4"
          >
            <div className="min-w-0">
              <p className="font-semibold text-slate-900 truncate">{m.subject}</p>
              <p className="text-sm text-slate-500 mt-0.5">
                {categoryLabel(m.category)} · Sent{" "}
                {new Date(m.created_at).toLocaleDateString()}
              </p>
            </div>

            <Badge color={m.is_read ? "green" : "gray"}>
              {m.is_read ? "Read" : "Pending"}
            </Badge>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Contact() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("bug_report");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const role = user?.role?.toUpperCase();

  if (!authLoading && isAuthenticated && role === "ADMIN") {
    return <Navigate to="/admin/messages" replace />;
  }

  const validate = () => {
    if (!subject.trim()) return "Subject is required.";
    if (subject.length > SUBJECT_MAX) return `Subject must be ${SUBJECT_MAX} characters or fewer.`;
    if (!message.trim()) return "Message is required.";
    if (message.length > MESSAGE_MAX) return `Message must be ${MESSAGE_MAX} characters or fewer.`;
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (submitting) return;

    const error = validate();
    if (error) {
      toast.error(error);
      return;
    }

    setSubmitting(true);

    try {
      await sendContactMessage({ subject: subject.trim(), category, message: message.trim() });

      setSent(true);
      setSubject("");
      setMessage("");
      setCategory("bug_report");
      setRefreshKey((k) => k + 1);
      toast.success("Message sent successfully.");
    } catch (err) {
      const detail = err.response?.data?.detail;

      if (err.response?.status === 401 || err.response?.status === 403) {
        toast.error("You must be signed in as a member or librarian to send a message.");
      } else if (detail) {
        toast.error(Array.isArray(detail) ? detail[0]?.msg || "Invalid input." : detail);
      } else {
        toast.error("Unable to send your message right now. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Navbar />

      <main className="pt-28 bg-slate-50 min-h-screen pb-20">
        <section className="max-w-3xl mx-auto px-6 py-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
              <MessageSquareText size={22} />
            </div>

            <div>
              <h1 className="text-3xl font-bold text-slate-900">
                Contact Library Administration
              </h1>
              <p className="text-slate-500 mt-1">
                Have a problem with the library? Send a message to the administration team.
              </p>
            </div>
          </div>

          {authLoading ? (
            <Card hover={false} className="mt-8">
              <div className="h-40 animate-pulse bg-slate-100 rounded-xl" />
            </Card>
          ) : !isAuthenticated ? (
            <Card hover={false} className="mt-8 text-center py-12">
              <p className="text-slate-600">
                Please sign in as a member or librarian to contact the administration team.
              </p>
              <Link
                to="/login"
                className="inline-block mt-5 px-6 py-3 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 transition"
              >
                Log In
              </Link>
            </Card>
          ) : (
            <>
              <Card hover={false} className="mt-8">
                {sent && (
                  <div className="mb-6 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 px-5 py-4 text-sm font-medium">
                    Message sent successfully. The administration team will review it soon.
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">
                  <Input
                    label="Subject"
                    placeholder="Briefly describe the issue"
                    value={subject}
                    maxLength={SUBJECT_MAX}
                    onChange={(e) => setSubject(e.target.value)}
                    disabled={submitting}
                  />

                  <Select
                    label="Category"
                    options={CONTACT_CATEGORIES}
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    disabled={submitting}
                  />

                  <div className="w-full">
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Message
                    </label>

                    <textarea
                      value={message}
                      maxLength={MESSAGE_MAX}
                      onChange={(e) => setMessage(e.target.value)}
                      disabled={submitting}
                      rows={6}
                      placeholder="Describe the issue in detail..."
                      className="
                        w-full rounded-2xl border border-slate-200 bg-white shadow-sm
                        px-5 py-4 outline-none resize-y
                        transition-all duration-300
                        hover:border-blue-300
                        focus:border-blue-600 focus:ring-4 focus:ring-blue-100
                        disabled:bg-slate-50 disabled:text-slate-400
                      "
                    />

                    <p className="mt-1.5 text-xs text-slate-400 text-right">
                      {message.length}/{MESSAGE_MAX}
                    </p>
                  </div>

                  <div className="flex justify-end">
                    <Button type="submit" loading={submitting} icon={<Send size={16} />}>
                      Send Message
                    </Button>
                  </div>
                </form>
              </Card>

              <div key={refreshKey}>
                <MyMessages />
              </div>
            </>
          )}
        </section>
      </main>

      <Footer />
    </>
  );
}
