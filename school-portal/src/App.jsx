import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';
import { useHash } from './lib/useHash';
import { SCHOOL } from './lib/schoolInfo';
import { loadProfile, signOut } from './services/auth';
import Landing from './components/Landing';
import Login from './components/Login';
import AppShell from './components/AppShell';
import { Spinner } from './components/kit';
import StudentOnboarding from './components/StudentOnboarding';
import AdminHome from './components/AdminHome';
import AdminDashboard from './components/AdminDashboard';
import Broadsheet from './components/Broadsheet';
import PeopleManager from './components/PeopleManager';
import TeacherDashboard from './components/TeacherDashboard';
import TeacherHome from './components/TeacherHome';
import ClassTeacherPanel from './components/ClassTeacherPanel';
import TeacherMatrixGrid from './components/TeacherMatrixGrid';
import StudentHome from './components/StudentHome';
import StudentProfile from './components/StudentProfile';
import PrintReadyReportSheet from './components/PrintReadyReportSheet';
import ChangePassword from './components/ChangePassword';
import Welcome from './components/Welcome';

// [label, icon, page]. The cards on each dashboard open pages by their position here.
const PAGES = {
  admin: [
    ['Dashboard', 'home', (c) => <AdminHome go={c.go} />],
    ['Teachers and pupils', 'teach', () => <PeopleManager />],
    ['Term and classes', 'sliders', () => <AdminDashboard />],
    ['Broadsheet', 'chart', () => <Broadsheet />],
    ['Account', 'lock', () => <ChangePassword />],
  ],
  teacher: [
    ['Dashboard', 'home', (c) => <TeacherDashboard userId={c.userId} name={c.name} go={c.go} />],
    ['My profile', 'user', (c) => <TeacherHome teacherId={c.userId} />],
    ['My subjects', 'book', (c) => <TeacherMatrixGrid teacherId={c.userId} />],
    ['My class', 'users', (c) => <ClassTeacherPanel teacherId={c.userId} />],
    ['Account', 'lock', () => <ChangePassword />],
  ],
  student: [
    ['Dashboard', 'home', (c) => <StudentHome userId={c.userId} name={c.name} go={c.go} />],
    ['Check result', 'result', () => <PrintReadyReportSheet schoolName={SCHOOL.name} />],
    ['My profile', 'user', (c) => <StudentProfile userId={c.userId} />],
    ['Account', 'lock', () => <ChangePassword />],
  ],
};

const leave = async () => { await signOut(); window.location.hash = ''; };

export default function App() {
  const hash = useHash();
  const [session, setSession] = useState(undefined);
  const [profile, setProfile] = useState(undefined);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [page, setPage] = useState(0);
  const [welcome, setWelcome] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user?.id;
  useEffect(() => {
    setProfile(undefined); setPage(0); setError('');
    if (userId) loadProfile(userId).then(setProfile).catch((e) => setError(e.message));
  }, [userId]);

  useEffect(() => { setNotice(''); }, [hash]);

  // Someone who signs in on the wrong role's login page is sent back out
  const loginRole = hash.match(/^#\/login\/(admin|teacher|student)$/)?.[1] ?? null;
  const wrongPage = !!(profile && loginRole && profile.role !== loginRole);
  useEffect(() => {
    if (!wrongPage) return;
    setNotice(`That is a ${profile.role} account. Please use the ${profile.role} login.`);
    signOut();
  }, [wrongPage]);

  if (session === undefined || wrongPage) return <Spinner />;
  if (!session) return loginRole ? <Login role={loginRole} notice={notice} onSignedIn={() => setWelcome(true)} /> : <Landing />;
  if (error) return <p role="alert" className="p-4 text-red-700">Something went wrong: {error} <button className="underline" onClick={leave}>Sign out</button></p>;
  if (profile === undefined) return <Spinner />;
  if (!profile) return <p className="p-4">Your account has no profile yet. Please ask the Admin. <button className="underline" onClick={leave}>Sign out</button></p>;
  if (profile.role === 'student' && !profile.onboarded)
    return <StudentOnboarding name={profile.full_name} onDone={() => setProfile({ ...profile, onboarded: true })} />;
  if (welcome) return <Welcome name={profile.full_name} onDone={() => setWelcome(false)} />;

  const pages = PAGES[profile.role];
  const ctx = { userId, name: profile.full_name, go: setPage };
  return (
    <AppShell role={profile.role} name={profile.full_name} nav={pages.map(([l, i]) => [l, i])} page={page} onPage={setPage} onSignOut={leave}>
      {pages[page][2](ctx)}
    </AppShell>
  );
}
