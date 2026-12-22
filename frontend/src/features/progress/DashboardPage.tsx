import { useQuery } from '@tanstack/react-query';
import { PlayCircle, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { apiClient } from '../../services/apiClient';

function EnrollmentCard({ courseId }: { courseId: string }) {
  const { data: course } = useQuery({
    queryKey: ['course', courseId],
    queryFn: () => apiClient.getCourse(courseId),
  });
  const { data: progress } = useQuery({
    queryKey: ['progress', courseId],
    queryFn: () => apiClient.getProgress(courseId),
    staleTime: 0,
    refetchOnMount: 'always',
  });

  if (!course || !progress) return null;

  const firstLessonId =
    progress.next_lesson_id ||
    course.levels[0]?.modules[0]?.lessons[0]?.id ||
    '';

  return (
    <Card className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-bold text-slate-900">{course.title}</h3>
          <p className="text-xs text-slate-500">
            {progress.completed_lesson_ids.length} of {progress.total_lessons} lessons completed
          </p>
        </div>
        {progress.course_completed ? (
          <Badge tone="emerald">
            <CheckCircle2 className="mr-1 h-3 w-3" /> Completed
          </Badge>
        ) : (
          <Badge tone="indigo">{progress.progress_percent}%</Badge>
        )}
      </div>

      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 transition-all"
          style={{ width: `${progress.progress_percent}%` }}
        />
      </div>

      <div className="flex justify-end">
        {firstLessonId && (
          <Link to={`/learn/${course.id}/${firstLessonId}`}>
            <Button>
              <PlayCircle className="h-4 w-4" />
              {progress.course_completed ? 'Review Course' : 'Resume Learning'}
            </Button>
          </Link>
        )}
      </div>
    </Card>
  );
}

export function DashboardPage() {
  const { data: enrollments = [], isLoading } = useQuery({
    queryKey: ['my-enrollments'],
    queryFn: () => apiClient.myEnrollments(),
    staleTime: 0,
    refetchOnMount: 'always',
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Your Learning Dashboard</h1>
        <Link to="/">
          <Button variant="secondary">Browse Catalog</Button>
        </Link>
      </div>

      {isLoading && <p className="text-sm text-slate-500">Loading your enrollments...</p>}

      {!isLoading && enrollments.length === 0 && (
        <Card className="space-y-3 text-center">
          <p className="text-slate-600">You have not enrolled in any courses yet.</p>
          <Link to="/">
            <Button>Explore React Interactive Mastery</Button>
          </Link>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {enrollments.map((enr) => (
          <EnrollmentCard key={enr.id} courseId={enr.course_id} />
        ))}
      </div>
    </div>
  );
}
