import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { apiClient } from '../../services/apiClient';
import type { User } from '../../types/api';

export function CourseOverviewPage({ user }: { user: User | null }) {
  const { courseId = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: course, isLoading } = useQuery({
    queryKey: ['course', courseId],
    queryFn: () => apiClient.getCourse(courseId),
    enabled: Boolean(courseId),
  });

  const [selectedLevelId, setSelectedLevelId] = useState<string>('');

  useEffect(() => {
    if (course && !selectedLevelId) {
      const def = course.levels.find((l) => l.is_default) || course.levels[0];
      if (def) setSelectedLevelId(def.id);
    }
  }, [course, selectedLevelId]);

  const enrollMutation = useMutation({
    mutationFn: () => apiClient.enroll(courseId, selectedLevelId || undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-enrollments'] });
      const level = course?.levels.find((l) => l.id === selectedLevelId) || course?.levels[0];
      const firstLesson = level?.modules[0]?.lessons[0];
      if (firstLesson) {
        navigate(`/learn/${courseId}/${firstLesson.id}`);
      } else {
        navigate('/dashboard');
      }
    },
  });

  if (isLoading || !course) {
    return <p className="text-sm text-slate-400">Loading course details...</p>;
  }

  const activeLevel = course.levels.find((l) => l.id === selectedLevelId) || course.levels[0];

  function handleStart() {
    if (!user) {
      navigate('/auth');
      return;
    }
    enrollMutation.mutate();
  }

  return (
    <div className="space-y-8">
      <Card className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {course.topics.map((t) => (
            <Badge key={t}>{t}</Badge>
          ))}
        </div>
        <h1 className="text-3xl font-bold text-white">{course.title}</h1>
        <p className="text-slate-300">{course.description}</p>
      </Card>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-white">1. Choose Your Starting Level</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {course.levels.map((lvl) => {
            const isSelected = lvl.id === activeLevel?.id;
            return (
              <button
                key={lvl.id}
                type="button"
                onClick={() => setSelectedLevelId(lvl.id)}
                className={`rounded-2xl border p-4 text-left transition ${
                  isSelected
                    ? 'border-indigo-500 bg-indigo-500/10'
                    : 'border-slate-800 bg-slate-900 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">{lvl.name}</span>
                  {lvl.is_default && <Badge tone="emerald">Recommended Default</Badge>}
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Passing threshold: {lvl.required_score}% • {lvl.modules.length} module(s)
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {activeLevel && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-white">2. Curriculum ({activeLevel.name})</h2>
          {activeLevel.modules.map((mod) => (
            <Card key={mod.id} className="space-y-3">
              <h3 className="font-semibold text-white">{mod.title}</h3>
              <ul className="space-y-2">
                {mod.lessons.map((les) => (
                  <li
                    key={les.id}
                    className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm"
                  >
                    <span className="flex items-center gap-2 text-slate-200">
                      <BookOpen className="h-4 w-4 text-indigo-400" />
                      {les.title}
                    </span>
                    <span className="text-xs text-slate-400">{les.estimated_minutes} min</span>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}

      <div className="flex items-center justify-end gap-3">
        <Button onClick={handleStart} disabled={enrollMutation.isPending}>
          <Play className="h-4 w-4" />
          {user ? 'Start Learning Path' : 'Sign In to Enroll'}
        </Button>
      </div>

      {enrollMutation.isError && (
        <p className="text-sm text-rose-400">
          {enrollMutation.error instanceof Error ? enrollMutation.error.message : 'Enrollment failed'}
        </p>
      )}
    </div>
  );
}
