/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AdminAuthProvider } from './context/AdminAuthContext';
import { AppProvider, useApp } from './context/AppContext';
import { EpisodePlayerModal } from './components/EpisodePlayerModal';
import { GlobalSearchOverlay } from './components/GlobalSearchOverlay';
import { KeyboardShortcutsOverlay } from './components/KeyboardShortcutsOverlay';
import { ToastContainer } from './components/ToastContainer';
import { AdminAnalyticsScreen } from './components/screens/AdminAnalyticsScreen';
import { AdminBulkUploadScreen } from './components/screens/AdminBulkUploadScreen';
import { AdminCommunicationsScreen } from './components/screens/AdminCommunicationsScreen';
import { AdminContentManagementScreen } from './components/screens/AdminContentManagementScreen';
import { AdminOverviewScreen } from './components/screens/AdminOverviewScreen';
import { AdminPaymentsScreen } from './components/screens/AdminPaymentsScreen';
import { AdminScholarManagementScreen } from './components/screens/AdminScholarManagementScreen';
import { AdminSystemSettingsScreen } from './components/screens/AdminSystemSettingsScreen';
import { AdminUserManagementScreen } from './components/screens/AdminUserManagementScreen';
import { AppearanceSettingsScreen } from './components/screens/AppearanceSettingsScreen';
import { CommunityHubScreen } from './components/screens/CommunityHubScreen';
import { ContentCreatorStudioScreen } from './components/screens/ContentCreatorStudioScreen';
import { CreateAccountScreen } from './components/screens/CreateAccountScreen';
import { CreateThreadScreen } from './components/screens/CreateThreadScreen';
import { EpisodeDetailScreen } from './components/screens/EpisodeDetailScreen';
import { ExploreScreen } from './components/screens/ExploreScreen';
import { HomeScreen } from './components/screens/HomeScreen';
import { LandingScreen } from './components/screens/LandingScreen';
import { MasterArchiveScreen } from './components/screens/MasterArchiveScreen';
import { NotificationCenterScreen } from './components/screens/NotificationCenterScreen';
import { PermissionsAccessControlScreen } from './components/screens/PermissionsAccessControlScreen';
import { ProfileScreen } from './components/screens/ProfileScreen';
import { ResearchAssetRepositoryScreen } from './components/screens/ResearchAssetRepositoryScreen';
import { SavedLibraryScreen } from './components/screens/SavedLibraryScreen';
import { ScholarAnalyticsDashboardScreen } from './components/screens/ScholarAnalyticsDashboardScreen';
import { ScholarRevenueDashboardScreen } from './components/screens/ScholarRevenueDashboardScreen';
import { ScholarsDirectoryScreen } from './components/screens/ScholarsDirectoryScreen';
import { SettingsScreen } from './components/screens/SettingsScreen';
import { SignInScreen } from './components/screens/SignInScreen';
import { TaskDelegationScreen } from './components/screens/TaskDelegationScreen';
import { WalletPayoutsScreen } from './components/screens/WalletPayoutsScreen';

const ScreenRouter: React.FC = () => {
  const { currentScreen, transition } = useApp();

  const transitionClass =
    transition === 'slide_up'
      ? 'animate-okkhor-slide-up'
      : transition === 'push' || transition === 'push_back'
        ? 'animate-okkhor-fade-in'
        : '';

  const renderScreen = () => {
    switch (currentScreen) {
      case 'landing':
        return <LandingScreen />;
      case 'episode-detail':
        return <EpisodeDetailScreen />;
      case 'create-thread':
        return <CreateThreadScreen />;
      case 'sign-in':
        return <SignInScreen />;
      case 'appearance-settings':
        return <AppearanceSettingsScreen />;
      case 'home':
        return <HomeScreen />;
      case 'profile':
        return <ProfileScreen />;
      case 'archive':
        return <MasterArchiveScreen />;
      case 'settings':
        return <SettingsScreen />;
      case 'create-account':
        return <CreateAccountScreen />;
      case 'explore':
        return <ExploreScreen />;
      case 'scholars':
        return <ScholarsDirectoryScreen />;
      case 'community':
        return <CommunityHubScreen />;
      case 'notifications':
        return <NotificationCenterScreen />;
      case 'repository':
        return <ResearchAssetRepositoryScreen />;
      case 'creator-studio':
        return <ContentCreatorStudioScreen />;
      case 'revenue':
        return <ScholarRevenueDashboardScreen />;
      case 'analytics':
        return <ScholarAnalyticsDashboardScreen />;
      case 'wallet':
        return <WalletPayoutsScreen />;
      case 'permissions':
        return <PermissionsAccessControlScreen />;
      case 'tasks':
        return <TaskDelegationScreen />;
      case 'admin-panel':
        return <AdminOverviewScreen />;
      case 'admin-users':
        return <AdminUserManagementScreen />;
      case 'admin-scholars':
        return <AdminScholarManagementScreen />;
      case 'admin-content':
        return <AdminContentManagementScreen />;
      case 'admin-bulk-upload':
        return <AdminBulkUploadScreen />;
      case 'admin-payments':
        return <AdminPaymentsScreen />;
      case 'admin-analytics':
        return <AdminAnalyticsScreen />;
      case 'admin-communications':
        return <AdminCommunicationsScreen />;
      case 'admin-settings':
        return <AdminSystemSettingsScreen />;
      case 'library':
        return <SavedLibraryScreen />;
      default:
        return <LandingScreen />;
    }
  };

  return (
    <div key={currentScreen} className={transitionClass}>
      {renderScreen()}
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AdminAuthProvider>
        <ScreenRouter />
        <GlobalSearchOverlay />
        <EpisodePlayerModal />
        <KeyboardShortcutsOverlay />
        <ToastContainer />
      </AdminAuthProvider>
    </AppProvider>
  );
}
