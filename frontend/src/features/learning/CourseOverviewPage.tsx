import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Lock, Play } from 'lucide-react';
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
    mutationFn: async (targetLessonId?: string) => {
      await apiClient.enroll(courseId, selectedLevelId || undefined);
      return targetLessonId;
    },
    onSuccess: (targetLessonId) => {
      queryClient.invalidateQueries({ queryKey: ['my-enrollments'] });
      if (targetLessonId) {
        navigate(`/learn/${courseId}/${targetLessonId}`);
        return;
      }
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
    return <p className="text-sm text-slate-500">Loading course details...</p>;
  }

  const activeLevel = course.levels.find((l) => l.id === selectedLevelId) || course.levels[0];

  function handleStart(targetLessonId?: string) {
    if (!user) {
      navigate('/auth');
      return;
    }
    enrollMutation.mutate(targetLessonId);
  }

  return (
    <div className="space-y-8">
      <Card className="space-y-4 bg-gradient-to-br from-white to-indigo-50/50">
        <div className="flex flex-wrap gap-2">
          {course.topics.map((t) => (
            <Badge key={t}>{t}</Badge>
          ))}
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">{course.title}</h1>
        <p className="text-slate-600">{course.description}</p>
      </Card>

      {course.levels.length > 1 && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Choose Your Starting Level</h2>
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
                      ? 'border-indigo-500 bg-indigo-50 shadow-sm'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900">{lvl.name}</span>
                    {lvl.is_default && <Badge tone="emerald">Recommended Default</Badge>}
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Passing threshold: {lvl.required_score}% • {lvl.modules.length} module(s)
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {activeLevel && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            End-to-End Curriculum ({activeLevel.modules.reduce((acc, m) => acc + m.lessons.length, 0)} Lessons)
          </h2>
          {activeLevel.modules.map((mod) => (
            <Card key={mod.id} className="space-y-3">
              <h3 className="font-bold text-slate-900">{mod.title}</h3>
              <ul className="space-y-2">
                {mod.lessons.map((les) => (
                  <li
                    key={les.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 text-sm transition hover:border-indigo-200 hover:bg-indigo-50/40"
                  >
                    <span className="flex items-center gap-2 font-medium text-slate-800">
                      <BookOpen className="h-4 w-4 shrink-0 text-indigo-600" />
                      {les.title}
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-medium text-slate-500">{les.estimated_minutes} min</span>
                      <Button
                        variant={user ? 'primary' : 'secondary'}
                        onClick={() => handleStart(les.id)}
                        disabled={enrollMutation.isPending}
                        className="px-3 py-1.5 text-xs"
                        aria-label={user ? `Play ${les.title}` : `Sign in to play ${les.title}`}
                      >
                        {user ? <Play className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                        {user ? 'Play' : 'Sign in to Play'}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}

      <div className="flex items-center justify-end gap-3">
        <Button onClick={() => handleStart()} disabled={enrollMutation.isPending}>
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
