/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { EpisodePlayerModal } from './components/EpisodePlayerModal';
import { KeyboardShortcutsOverlay } from './components/KeyboardShortcutsOverlay';
import { ToastContainer } from './components/ToastContainer';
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
      <ScreenRouter />
      <EpisodePlayerModal />
      <KeyboardShortcutsOverlay />
      <ToastContainer />
    </AppProvider>
  );
}
