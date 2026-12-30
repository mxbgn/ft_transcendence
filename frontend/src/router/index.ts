import { createRouter, createWebHistory } from 'vue-router';
import HomePage from '@/pages/HomePage.vue';
import { useAuthStore } from '@/stores/auth';

declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean;
    guestOnly?: boolean;
    title?: string;
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomePage, meta: { title: 'Tasks' } },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/pages/LoginPage.vue'),
      meta: { guestOnly: true, title: 'Log in' },
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('@/pages/RegisterPage.vue'),
      meta: { guestOnly: true, title: 'Sign up' },
    },
    {
      path: '/privacy',
      name: 'privacy',
      component: () => import('@/pages/PrivacyPage.vue'),
      meta: { title: 'Privacy Policy' },
    },
    {
      path: '/terms',
      name: 'terms',
      component: () => import('@/pages/TermsPage.vue'),
      meta: { title: 'Terms of Service' },
    },
    {
      path: '/tasks/new',
      name: 'task-new',
      component: () => import('@/pages/CreateTaskPage.vue'),
      meta: { requiresAuth: true, title: 'Post a task' },
    },
    {
      path: '/status',
      name: 'status',
      component: () => import('../pages/StatusPage.vue'),
    },
    {
      path: '/tasks/:id',
      name: 'task',
      component: () => import('@/pages/TaskDetailPage.vue'),
      meta: { title: 'Task' },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/pages/NotFoundPage.vue'),
      meta: { title: 'Page not found' },
    },
  ],
});

let sessionChecked = false;

router.beforeEach(async (to) => {
  const auth = useAuthStore();

  if (!sessionChecked) {
    sessionChecked = true;
    await auth.fetchMe();
  }

  if (to.meta.requiresAuth && !auth.isLoggedIn) {
    return { name: 'login', query: { redirect: to.fullPath } };
  }

  if (to.meta.guestOnly && auth.isLoggedIn) {
    return { name: 'home' };
  }
});

router.afterEach((to, from, failure) => {
  if (!failure && typeof to.meta.title === 'string') {
    document.title = `${to.meta.title} - Task Marketplace`;
  }
});

export default router;
