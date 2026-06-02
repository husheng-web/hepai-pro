import { Navigate, Route, Routes } from 'react-router-dom'
import LoginPage from '../pages/Login'
import OnboardingPage from '../pages/Onboarding'
import ProfileConfirmPage from '../pages/ProfileConfirm'
import HomePage from '../pages/Home'
import MatchPage from '../pages/Match'
import CardDetailPage from '../pages/CardDetail'
import MeetupSendPage from '../pages/MeetupSend'
import InboxPage from '../pages/Inbox'
import MeetupDetailPage from '../pages/MeetupDetail'
import FindModePage from '../pages/FindMode'
import MemoPage from '../pages/Memo'
import CrmPage from '../pages/Crm'
import ContactDetailPage from '../pages/ContactDetail'
import ProfilePage from '../pages/Profile'
import ProfileEditPage from '../pages/ProfileEdit'
import IcebreakerPage from '../pages/Icebreaker'
import QuotaLimitPage from '../pages/QuotaLimit'
import MeetupFailPage from '../pages/MeetupFail'
import ActivitySwitchPage from '../pages/ActivitySwitch'
import FollowupsPage from '../pages/Followups'
import ScanPage from '../pages/Scan'
import EnterprisePage from '../pages/Enterprise'
import OrganizerPage from '../pages/Organizer'

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/onboarding" element={<OnboardingPage />} />
      <Route path="/onboarding/confirm" element={<ProfileConfirmPage />} />
      <Route path="/home" element={<HomePage />} />
      <Route path="/match" element={<MatchPage />} />
      <Route path="/card/:id" element={<CardDetailPage />} />
      <Route path="/icebreaker/:id" element={<IcebreakerPage />} />
      <Route path="/quota-limit" element={<QuotaLimitPage />} />
      <Route path="/meetup/send/:id" element={<MeetupSendPage />} />
      <Route path="/inbox" element={<InboxPage />} />
      <Route path="/meetup/:id/find" element={<FindModePage />} />
      <Route path="/meetup/:id/memo" element={<MemoPage />} />
      <Route path="/meetup/:id/fail" element={<MeetupFailPage />} />
      <Route path="/meetup/:id" element={<MeetupDetailPage />} />
      <Route path="/crm" element={<CrmPage />} />
      <Route path="/contact/:id" element={<ContactDetailPage />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/profile/edit" element={<ProfileEditPage />} />
      <Route path="/followups" element={<FollowupsPage />} />
      <Route path="/activity/switch" element={<ActivitySwitchPage />} />
      <Route path="/scan" element={<ScanPage />} />
      <Route path="/enterprise" element={<EnterprisePage />} />
      <Route path="/organizer" element={<OrganizerPage />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}
