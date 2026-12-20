import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Search, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { apiClient } from '../../services/apiClient';

export function CatalogPage() {
  const [topic, setTopic] = useState('');
  const { data: courses = [], isLoading, error } = useQuery({
    queryKey: ['courses', topic],
    queryFn: () => apiClient.listCourses(topic || undefined),
  });

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-indigo-500/20 bg-gradient-to-br from-indigo-950/60 via-slate-900 to-slate-950 p-8">
        <div className="max-w-2xl space-y-4">
          <Badge tone="indigo">
            <Sparkles className="mr-1 h-3 w-3" /> Guided AI Programming Courses
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Learn to Code with Your Personal AI Teacher
          </h1>
          <p className="text-slate-300">
            Choose your starting level, watch interactive code demos, ask the Grok-powered AI tutor
            questions in context, and master concepts with adaptive quizzes.
          </p>
        </div>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-xl font-semibold text-white">Course Catalog</h2>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Filter by topic (e.g. React, Hooks)..."
            className="w-full rounded-lg border border-slate-700 bg-slate-900 py-2 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      {isLoading && <p className="text-sm text-slate-400">Loading courses...</p>}
      {error && <p className="text-sm text-rose-400">Failed to load courses.</p>}

      <div className="grid gap-6 md:grid-cols-2">
        {courses.map((course) => (
          <Card key={course.id} className="flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {course.topics.map((t) => (
                  <Badge key={t} tone="slate">
                    {t}
                  </Badge>
                ))}
              </div>
              <h3 className="text-xl font-semibold text-white">{course.title}</h3>
              <p className="text-sm leading-relaxed text-slate-300">{course.description}</p>
            </div>
            <div className="flex justify-end">
              <Link to={`/courses/${course.id}`}>
                <Button>
                  Explore Course <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
