import { createBrowserRouter } from 'react-router'

import { AppLayout } from '@/components/layout/AppLayout'
import { RequireAuth } from '@/components/layout/RequireAuth'
import { CalendarPage } from '@/pages/CalendarPage'
import { ClassPage } from '@/pages/ClassPage'
import { CreateAcademyPage } from '@/pages/CreateAcademyPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { DrillDetailPage } from '@/pages/DrillDetailPage'
import { DrillsPage } from '@/pages/DrillsPage'
import { EvaluationPage } from '@/pages/EvaluationPage'
import { GroupDetailPage } from '@/pages/GroupDetailPage'
import { GroupsPage } from '@/pages/GroupsPage'
import { LoginPage } from '@/pages/LoginPage'
import { MatchPage } from '@/pages/MatchPage'
import { MyStudentComparePage } from '@/pages/MyStudentComparePage'
import { MyStudentMatchPage } from '@/pages/MyStudentMatchPage'
import { MyStudentNewMatchPage } from '@/pages/MyStudentNewMatchPage'
import { MyStudentPage } from '@/pages/MyStudentPage'
import { NewDrillPage } from '@/pages/NewDrillPage'
import { NewEvaluationPage } from '@/pages/NewEvaluationPage'
import { NewGroupPage } from '@/pages/NewGroupPage'
import { NewMatchPage } from '@/pages/NewMatchPage'
import { NewPasswordPage } from '@/pages/NewPasswordPage'
import { NewSessionPage } from '@/pages/NewSessionPage'
import { NewStudentPage } from '@/pages/NewStudentPage'
import { NewVideoPage } from '@/pages/NewVideoPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { SessionDetailPage } from '@/pages/SessionDetailPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { StudentDetailPage } from '@/pages/StudentDetailPage'
import { StudentsPage } from '@/pages/StudentsPage'
import { TodayPage } from '@/pages/TodayPage'
import { TrainingsPage } from '@/pages/TrainingsPage'
import { VideoComparePage } from '@/pages/VideoComparePage'

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/nueva-contrasena', element: <NewPasswordPage /> },
  {
    path: '/crear-academia',
    element: (
      <RequireAuth require="no-academy">
        <CreateAcademyPage />
      </RequireAuth>
    ),
  },
  {
    path: '/',
    element: (
      <RequireAuth>
        <AppLayout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <TodayPage /> },
      { path: 'clase/:sessionId', element: <ClassPage /> },
      { path: 'alumnos', element: <StudentsPage /> },
      { path: 'alumnos/nuevo', element: <NewStudentPage /> },
      { path: 'alumnos/:studentId', element: <StudentDetailPage /> },
      { path: 'alumnos/:studentId/evaluaciones/nueva', element: <NewEvaluationPage /> },
      { path: 'alumnos/:studentId/evaluaciones/:evaluationId', element: <EvaluationPage /> },
      { path: 'alumnos/:studentId/partidos/nuevo', element: <NewMatchPage /> },
      { path: 'alumnos/:studentId/partidos/:matchId', element: <MatchPage /> },
      { path: 'alumnos/:studentId/videos/nuevo', element: <NewVideoPage /> },
      { path: 'alumnos/:studentId/videos/comparar', element: <VideoComparePage />, handle: { wide: true } },
      { path: 'alumnos/grupos', element: <GroupsPage /> },
      { path: 'alumnos/grupos/nuevo', element: <NewGroupPage /> },
      { path: 'alumnos/grupos/:groupId', element: <GroupDetailPage /> },
      { path: 'entrenamientos', element: <CalendarPage />, handle: { wide: true } },
      { path: 'entrenamientos/sesiones', element: <TrainingsPage /> },
      { path: 'entrenamientos/sesiones/nueva', element: <NewSessionPage /> },
      { path: 'entrenamientos/sesiones/:sessionId', element: <SessionDetailPage />, handle: { wide: true } },
      { path: 'entrenamientos/ejercicios', element: <DrillsPage /> },
      { path: 'entrenamientos/ejercicios/nuevo', element: <NewDrillPage /> },
      { path: 'entrenamientos/ejercicios/:drillId', element: <DrillDetailPage /> },
      { path: 'mi-alumno/:studentId', element: <MyStudentPage /> },
      { path: 'mi-alumno/:studentId/partidos/nuevo', element: <MyStudentNewMatchPage /> },
      { path: 'mi-alumno/:studentId/partidos/:matchId', element: <MyStudentMatchPage /> },
      { path: 'mi-alumno/:studentId/videos/comparar', element: <MyStudentComparePage />, handle: { wide: true } },
      { path: 'panel', element: <DashboardPage /> },
      { path: 'ajustes', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
