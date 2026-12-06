'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Plus, X, Phone, Mail } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { createGroup } from '@/actions/group';
import { unwrap, messageOf } from '@/lib/action-result';
import { toast } from 'sonner';

export default function NewGroupPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [creatorPhone, setCreatorPhone] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberPhone, setMemberPhone] = useState('');
  const [members, setMembers] = useState<Array<{ email: string; phone: string }>>([]);
  const [saving, setSaving] = useState(false);

  const addMember = () => {
    if (!memberEmail || !memberEmail.includes('@')) {
      toast.error('Please enter a valid email address');
      return;
    }
    if (!memberPhone || memberPhone.trim().length < 5) {
      toast.error('Please enter a valid phone number');
      return;
    }
    const emailNorm = memberEmail.toLowerCase().trim();
    const phoneNorm = memberPhone.trim();

    if (members.some(m => m.email === emailNorm)) {
      toast.error('Member with this email is already added');
      return;
    }
    if (members.some(m => m.phone === phoneNorm) || creatorPhone.trim() === phoneNorm) {
      toast.error('Member with this phone number is already added');
      return;
    }

    setMembers([...members, { email: emailNorm, phone: phoneNorm }]);
    setMemberEmail('');
    setMemberPhone('');
  };

  const removeMember = (email: string) => {
    setMembers(members.filter(m => m.email !== email));
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      toast.error('Please enter a group name');
      return;
    }
    if (!creatorPhone.trim()) {
      toast.error('Your phone number is compulsory');
      return;
    }

    setSaving(true);
    try {
      const finalMembers = [...members];
      const currentEmail = memberEmail.toLowerCase().trim();
      const currentPhone = memberPhone.trim();

      if (currentEmail && currentEmail.includes('@') && currentPhone) {
        if (
          finalMembers.some(m => m.email === currentEmail) || 
          finalMembers.some(m => m.phone === currentPhone) || 
          creatorPhone.trim() === currentPhone
        ) {
          toast.error('Duplicate email or phone detected in member inputs');
          setSaving(false);
          return;
        }
        finalMembers.push({ email: currentEmail, phone: currentPhone });
      }

      unwrap(await createGroup({
        name: name.trim(),
        description: description.trim(),
        creatorPhone: creatorPhone.trim(),
        members: finalMembers,
      }));

      toast.success('Group created successfully!');
      router.push('/groups');
    } catch (error) {
      toast.error(messageOf(error, 'Failed to create group'));
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="px-5 pt-4 pb-20 max-w-xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3 mb-8"
      >
        <button
          id="back-from-new-group"
          onClick={() => router.back()}
          className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center cursor-pointer"
        >
          <ArrowLeft size={18} />
        </button>
        <h1 className="text-xl font-bold">new group</h1>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="space-y-5"
      >
        {/* Group Name */}
        <div>
          <label htmlFor="group-name" className="text-xs text-muted-foreground font-black mb-1.5 uppercase tracking-wider block">group name</label>
          <input
            id="group-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="trip to goa, dinner, rent..."
            className="w-full h-12 px-4 rounded-2xl bg-secondary text-sm text-foreground placeholder:text-muted-foreground outline-none transition-all focus:ring-2 focus:ring-foreground/20"
          />
        </div>

        {/* Description */}
        <div>
          <label htmlFor="group-description" className="text-xs text-muted-foreground font-black mb-1.5 uppercase tracking-wider block">description</label>
          <input
            id="group-description"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="optional description"
            className="w-full h-12 px-4 rounded-2xl bg-secondary text-sm text-foreground placeholder:text-muted-foreground outline-none transition-all focus:ring-2 focus:ring-foreground/20"
          />
        </div>

        {/* Creator Phone */}
        <div>
          <label htmlFor="creator-phone" className="text-xs text-muted-foreground font-black mb-1.5 uppercase tracking-wider block">your phone number</label>
          <div className="relative">
            <Phone size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              id="creator-phone"
              type="tel"
              value={creatorPhone}
              onChange={(e) => setCreatorPhone(e.target.value)}
              placeholder="e.g. +91 9988776655"
              className="w-full h-12 pl-11 pr-4 rounded-2xl bg-secondary text-sm text-foreground placeholder:text-muted-foreground outline-none transition-all focus:ring-2 focus:ring-foreground/20"
            />
          </div>
        </div>

        {/* Add Members */}
        <div role="group" aria-labelledby="add-members-heading" className="p-4 rounded-3xl bg-secondary/35 border border-border/80 space-y-3">
          <span id="add-members-heading" className="text-xs text-muted-foreground font-black uppercase tracking-wider block">add members</span>
          
          <div className="flex flex-col gap-2">
            <div className="relative">
              <Mail size={16} aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <label htmlFor="member-email" className="sr-only">member&apos;s email</label>
              <input
                id="member-email"
                type="email"
                value={memberEmail}
                onChange={(e) => setMemberEmail(e.target.value)}
                placeholder="member's email"
                className="w-full h-11 pl-11 pr-4 rounded-2xl bg-background text-sm text-foreground placeholder:text-muted-foreground outline-none border border-border/50 focus:border-foreground/30 transition-all"
              />
            </div>
            
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Phone size={16} aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <label htmlFor="member-phone" className="sr-only">member&apos;s phone number</label>
                <input
                  id="member-phone"
                  type="tel"
                  value={memberPhone}
                  onChange={(e) => setMemberPhone(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addMember())}
                  placeholder="member's phone number"
                  className="w-full h-11 pl-11 pr-4 rounded-2xl bg-background text-sm text-foreground placeholder:text-muted-foreground outline-none border border-border/50 focus:border-foreground/30 transition-all"
                />
              </div>
              <button
                id="add-member"
                onClick={addMember}
                type="button"
                aria-label="Add this member to the group"
                className="w-11 h-11 rounded-2xl bg-foreground text-background flex items-center justify-center flex-shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
              >
                <Plus size={18} aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Member Chips */}
          {members.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-2 border-t border-border/30">
              {members.map((m) => (
                <motion.div
                  key={m.email}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-background border border-border/60 text-xs font-semibold text-foreground shadow-sm"
                >
                  <span className="opacity-90">{m.email}</span>
                  <span className="text-[10px] text-muted-foreground font-mono font-medium">({m.phone})</span>
                  <button
                    type="button"
                    onClick={() => removeMember(m.email)}
                    aria-label={`Remove ${m.email} from the group`}
                    className="text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <X size={12} aria-hidden="true" />
                  </button>
                </motion.div>
              ))}
            </div>
          )}

          <p className="text-[10px] text-muted-foreground leading-relaxed pt-1.5">
            Added members will be notified by email to join and view split details. No duplicate emails or phone numbers allowed.
          </p>
        </div>

        {/* Save */}
        <button
          id="save-group"
          onClick={handleSubmit}
          disabled={saving}
          className="w-full h-12 rounded-2xl bg-foreground text-background font-semibold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] hover:opacity-95 disabled:opacity-50 mt-4 cursor-pointer"
        >
          {saving ? (
            <>
              <span aria-hidden="true" className="w-5 h-5 border-2 border-background/30 border-t-background rounded-full animate-spin" />
              <span className="sr-only">Creating group…</span>
            </>
          ) : (
            'create group'
          )}
        </button>
      </motion.div>
    </div>
  );
}
