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
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-700 p-5 text-white shadow-lg sm:rounded-3xl sm:p-8 lg:p-10">
        <div className="max-w-2xl space-y-3 sm:space-y-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
            <Sparkles className="h-3.5 w-3.5" /> Guided AI Programming Courses
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
            Master React 19 & Angular 22 with Your Personal AI Teacher
          </h1>
          <p className="text-indigo-100">
            Follow one complete end-to-end path, experiment in the live code playground, ask the
            Grok-powered AI tutor questions in context, and master concepts with adaptive quizzes.
          </p>
        </div>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-xl font-bold text-slate-900">Course Catalog</h2>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Filter by topic (e.g. React, Hooks)..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>
      </div>

      {isLoading && <p className="text-sm text-slate-500">Loading courses...</p>}
      {error && <p className="text-sm text-rose-600">Failed to load courses.</p>}

      <div className="grid gap-6 md:grid-cols-2">
        {courses.map((course) => (
          <Card key={course.id} className="flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {course.topics.map((t) => (
                  <Badge key={t} tone="indigo">
                    {t}
                  </Badge>
                ))}
              </div>
              <h3 className="text-xl font-bold text-slate-900">{course.title}</h3>
              <p className="text-sm leading-relaxed text-slate-600">{course.description}</p>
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
