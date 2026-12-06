'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Users, TrendingDown, TrendingUp, Search } from 'lucide-react';
import Link from 'next/link';
import { getGroups } from '@/actions/group';
import { unwrapOr } from '@/lib/action-result';
import { formatCurrency, formatCompactCurrency } from '@/lib/constants';
import type { IGroup } from '@/types';


export default function GroupsPage() {
  const [groups, setGroups] = useState<IGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const data = unwrapOr(await getGroups(), []);
        setGroups(data as unknown as IGroup[]);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);



  const filteredGroups = groups.filter(g =>
    !searchQuery || g.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const activeGroups = filteredGroups.filter(g => g.status !== 'closed');
  const closedGroups = filteredGroups.filter(g => g.status === 'closed');

  const totalNetBalance = groups.reduce((sum, g) => sum + (g.userNetBalance || 0), 0);

  return (
    <div className="page-content">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between mb-4"
      >
        <div>
          <h1 className="text-2xl font-bold">groups</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {activeGroups.length} active · {closedGroups.length} closed
          </p>
        </div>
        <Link
          href="/groups/new"
          id="create-group"
          className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-foreground text-background text-sm font-semibold hover:opacity-90 transition-all shadow-sm cursor-pointer"
        >
          <Plus size={16} strokeWidth={2.5} />
          <span className="hidden sm:inline">new group</span>
        </Link>
      </motion.div>

      {/* Content area — skeleton while loading or real content when done */}
      {loading ? (
        <div className="animate-pulse space-y-6">
          {/* Search skeleton */}
          <div className="h-11 w-full rounded-2xl bg-secondary/40 border border-border/30" />
          {/* Summary card skeleton */}
          <div className="p-6 rounded-3xl bg-secondary/30 border border-border/30 flex items-center justify-between">
            <div className="space-y-2">
              <div className="h-2.5 w-20 rounded bg-secondary/60" />
              <div className="h-6 w-32 rounded bg-secondary" />
              <div className="h-2.5 w-28 rounded bg-secondary/60" />
            </div>
            <div className="h-8 w-24 rounded bg-secondary" />
          </div>
          {/* Group cards skeleton */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="p-5 rounded-2xl bg-secondary/30 border border-border/30 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-secondary" />
                  <div className="space-y-1.5 flex-1">
                    <div className="h-3.5 w-24 rounded bg-secondary" />
                    <div className="h-2.5 w-16 rounded bg-secondary/60" />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="h-2.5 w-10 rounded bg-secondary/60" />
                    <div className="h-3 w-16 rounded bg-secondary" />
                  </div>
                  <div className="h-6 w-20 rounded-full bg-secondary/40" />
                </div>
                <div className="flex -space-x-1.5">
                  {[1, 2, 3].map(j => (
                    <div key={j} className="w-6 h-6 rounded-full bg-secondary border-2 border-background" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
      <>
        {/* Search */}
        {groups.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.03 }}
          className="mb-6"
        >
          <div className="relative">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="search groups..."
              aria-label="Search groups"
              className="w-full h-11 pl-12 pr-4 rounded-2xl border border-border/60 bg-secondary/40 focus:bg-background focus:border-foreground/30 transition-all text-sm outline-none"
            />
          </div>
        </motion.div>
      )}

      {/* Net Split Summary Card */}
      {groups.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="glass-card mb-8 p-6 rounded-3xl flex items-center justify-between gap-4"
        >
          <div>
            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider mb-1">overall balance</p>
            <h2 className="text-xl font-black text-foreground">
              {totalNetBalance > 0.05 ? 'Owed to you' : totalNetBalance < -0.05 ? 'You owe' : 'All settled up'}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">across all split groups</p>
          </div>
          <div className="text-right">
            <span className={`text-2xl font-black tabular-nums ${
              totalNetBalance > 0.05 ? 'text-green-600' : totalNetBalance < -0.05 ? 'text-red-500' : 'text-muted-foreground'
            }`}>
              {totalNetBalance > 0.05 ? '+' : ''}{formatCompactCurrency(totalNetBalance)}
            </span>
          </div>
        </motion.div>
      )}

      {/* Groups list */}
      {filteredGroups.length === 0 && groups.length > 0 ? (
        <div className="text-center py-16">
          <p className="text-sm text-muted-foreground font-medium">no groups match your search</p>
        </div>
      ) : groups.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center py-20"
        >
          <div className="w-20 h-20 rounded-3xl bg-secondary mx-auto flex items-center justify-center mb-5 shadow-inner">
            <Users size={32} className="text-muted-foreground" />
          </div>
          <p className="text-base font-semibold text-foreground mb-1">no groups yet</p>
          <p className="text-sm text-muted-foreground mb-6">create a group to split expenses with friends</p>
          <Link
            href="/groups/new"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-foreground text-background text-sm font-semibold hover:opacity-90 transition-all cursor-pointer"
          >
            <Plus size={15} /> create group
          </Link>
        </motion.div>
      ) : (
        <div className="space-y-6">
          {/* Active Groups */}
          {activeGroups.length > 0 && (
            <div>
              {closedGroups.length > 0 && (
                <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider mb-3 px-1">active</p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 stagger-children">
                {activeGroups.map((group) => (
                  <GroupCard key={group._id} group={group} />
                ))}
              </div>
            </div>
          )}

          {/* Closed Groups */}
          {closedGroups.length > 0 && (
            <div>
              <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider mb-3 px-1">closed</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 stagger-children">
                {closedGroups.map((group) => (
                  <GroupCard key={group._id} group={group} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
      </>
      )}
    </div>

  );
}

function GroupCard({ group }: { group: IGroup }) {
  const isOwed = group.userNetBalance && group.userNetBalance > 0.05;
  const owes = group.userNetBalance && group.userNetBalance < -0.05;

  return (
    <Link href={`/groups/${group._id}`} className="block">
      <motion.div
        whileHover={{ y: -4 }}
        whileTap={{ scale: 0.97 }}
        className="glass-card p-5 rounded-2xl h-full flex flex-col gap-3"
      >
        {/* Top row: avatar + name + status */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center shrink-0 text-foreground">
              <Users size={17} />
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-sm truncate leading-tight">{group.name}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {group.members?.length || 0} members
              </p>
            </div>
          </div>
          {group.status === 'closed' && (
            <span className="text-[9px] bg-muted text-muted-foreground px-2 py-0.5 rounded-full font-bold uppercase tracking-wider shrink-0">
              closed
            </span>
          )}
        </div>

        {/* Balance */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] text-muted-foreground font-medium">total</p>
            <p className="text-xs font-semibold">{formatCurrency(group.totalExpenses || 0)}</p>
          </div>
          <div className="text-right">
            {isOwed ? (
              <div className="flex items-center gap-1 text-green-600">
                <TrendingUp size={13} />
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-wider">you get</p>
                  <p className="text-sm font-bold">+{formatCurrency(group.userNetBalance!)}</p>
                </div>
              </div>
            ) : owes ? (
              <div className="flex items-center gap-1 text-red-500">
                <TrendingDown size={13} />
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-wider">you owe</p>
                  <p className="text-sm font-bold">{formatCurrency(group.userNetBalance!)}</p>
                </div>
              </div>
            ) : (
              <span className="text-[11px] font-semibold text-muted-foreground bg-secondary px-2.5 py-1 rounded-full">
                settled ✓
              </span>
            )}
          </div>
        </div>

        {/* Member avatars */}
        <div className="flex -space-x-1.5 overflow-hidden">
          {group.members?.slice(0, 6).map((m, i) => (
            <div
              key={i}
              className="w-6 h-6 rounded-full bg-secondary border-2 border-background flex items-center justify-center text-[9px] font-black text-foreground"
              title={m.name}
            >
              {m.name?.charAt(0).toUpperCase()}
            </div>
          ))}
          {(group.members?.length || 0) > 6 && (
            <div className="w-6 h-6 rounded-full bg-muted border-2 border-background flex items-center justify-center text-[9px] font-bold text-muted-foreground">
              +{group.members.length - 6}
            </div>
          )}
        </div>
      </motion.div>
    </Link>
  );
}
