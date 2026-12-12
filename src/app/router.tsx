import { createBrowserRouter } from 'react-router'

import { AppLayout } from '@/components/layout/AppLayout'
import { RequireAuth } from '@/components/layout/RequireAuth'
import { CreateAcademyPage } from '@/pages/CreateAcademyPage'
import { DrillDetailPage } from '@/pages/DrillDetailPage'
import { DrillsPage } from '@/pages/DrillsPage'
import { GroupDetailPage } from '@/pages/GroupDetailPage'
import { GroupsPage } from '@/pages/GroupsPage'
import { LoginPage } from '@/pages/LoginPage'
import { NewDrillPage } from '@/pages/NewDrillPage'
import { NewGroupPage } from '@/pages/NewGroupPage'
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
      { path: 'alumnos/grupos', element: <GroupsPage /> },
      { path: 'alumnos/grupos/nuevo', element: <NewGroupPage /> },
      { path: 'alumnos/grupos/:groupId', element: <GroupDetailPage /> },
      { path: 'entrenamientos', element: <TrainingsPage /> },
      { path: 'entrenamientos/ejercicios', element: <DrillsPage /> },
      { path: 'entrenamientos/ejercicios/nuevo', element: <NewDrillPage /> },
      { path: 'entrenamientos/ejercicios/:drillId', element: <DrillDetailPage /> },
      { path: 'ajustes', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
