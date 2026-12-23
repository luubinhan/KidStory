/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  createBrowserRouter,
  createRoutesFromElements,
  Navigate,
  Outlet,
  Route,
  RouterProvider,
} from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { UserProgressProvider } from "./contexts/UserProgressContext";
import { CourseFeedbackFab } from "./components/course";
import DiscoverPage from "./pages/DiscoverPage";
import BookDetailPage from "./pages/BookDetailPage";
import CoursePage from "./pages/CoursePage";
import CourseHowToPlayPage from "./pages/CourseHowToPlayPage";
import CourseUnitPage from "./pages/CourseUnitPage";
import CourseUnitPracticePage from "./pages/CourseUnitPracticePage";
import DictionaryPage from "./pages/DictionaryPage";
import AssetsPage from "./pages/AssetsPage";
import SettingsPage from "./pages/SettingsPage";
import GamesV2Page from "./pages/GamesV2Page";
import DoreamonShopPage from "./pages/DoreamonShopPage";
import FishingGamePage from "./games/fishing/FishingGamePage";
import HungryDogGamePage from "./games/hungry-dog/HungryDogGamePage";
import MatchingPairsGamePage from "./games/matching-pairs/MatchingPairsGamePage";
import PicturePuzzleGamePage from "./games/picture-puzzle/PicturePuzzleGamePage";
import CaroGamePage from "./games/caro/CaroGamePage";
import CraneGamePage from "./games/crane/CraneGamePage";
import TeamTilesGamePage from "./games/team-tiles/TeamTilesGamePage";
import WordMarketGamePage from "./games/word-market/WordMarketGamePage";

const routerBasename = import.meta.env.BASE_URL.replace(/\/$/, "");

function AppLayout() {
  return (
    <UserProgressProvider>
      <div className="min-h-screen bg-[#f5f5f5] font-sans text-slate-900">
        <Outlet />
        <CourseFeedbackFab />
        <Toaster
          position="top-center"
          toastOptions={{
            duration: 3000,
            success: {
              style: {
                background: "#ecfdf5",
                border: "1px solid #86efac",
                color: "#166534",
              },
            },
            error: {
              style: {
                background: "#fef2f2",
                border: "1px solid #fca5a5",
                color: "#991b1b",
              },
            },
          }}
        />
      </div>
    </UserProgressProvider>
  );
}

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<AppLayout />}>
      <Route path="/" element={<DiscoverPage />} />
      <Route path="/course" element={<CoursePage />} />
      <Route path="/course/:unitId" element={<CourseUnitPage />} />
      <Route path="/course/:unitId/practice/:activityId" element={<CourseUnitPracticePage />} />
      <Route path="/how-to-play" element={<CourseHowToPlayPage />} />
      <Route path="/dictionary" element={<DictionaryPage />} />
      <Route path="/assets" element={<AssetsPage />} />
      <Route path="/doreamon-shop" element={<DoreamonShopPage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="/achievements" element={<Navigate to="/assets" replace />} />
      <Route path="/shop" element={<Navigate to="/assets" replace />} />
      <Route path="/games" element={<Navigate to="/games-v2" replace />} />
      <Route path="/games/:topicId" element={<Navigate to="/games-v2" replace />} />
      <Route path="/games-v2" element={<GamesV2Page />} />
      <Route path="/games-v2/fishing" element={<FishingGamePage />} />
      <Route path="/games-v2/hungry-dog" element={<HungryDogGamePage />} />
      <Route path="/games-v2/matching-pairs" element={<MatchingPairsGamePage />} />
      <Route path="/games-v2/picture-puzzle" element={<PicturePuzzleGamePage />} />
      <Route path="/games-v2/caro" element={<CaroGamePage />} />
      <Route path="/games-v2/crane" element={<CraneGamePage />} />
      <Route path="/games-v2/team-tiles" element={<TeamTilesGamePage />} />
      <Route path="/games-v2/word-market" element={<WordMarketGamePage />} />
      <Route path="/book/:id" element={<BookDetailPage />} />
    </Route>,
  ),
  { basename: routerBasename || undefined },
);

export default function App() {
  return <RouterProvider router={router} />;
}

