import { createBrowserRouter } from 'react-router'

import { AppLayout } from '@/components/layout/AppLayout'
import { RequireAuth } from '@/components/layout/RequireAuth'
import { CreateAcademyPage } from '@/pages/CreateAcademyPage'
import { LoginPage } from '@/pages/LoginPage'
import { NewStudentPage } from '@/pages/NewStudentPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { StudentDetailPage } from '@/pages/StudentDetailPage'
import { StudentsPage } from '@/pages/StudentsPage'
import { TodayPage } from '@/pages/TodayPage'
import { TrainingsPage } from '@/pages/TrainingsPage'

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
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
      { path: 'alumnos', element: <StudentsPage /> },
      { path: 'alumnos/nuevo', element: <NewStudentPage /> },
      { path: 'alumnos/:studentId', element: <StudentDetailPage /> },
      { path: 'entrenamientos', element: <TrainingsPage /> },
      { path: 'ajustes', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
