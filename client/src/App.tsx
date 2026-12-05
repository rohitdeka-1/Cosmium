import { lazy, Suspense, useState } from "react";
import { ChevronRight, Menu, PanelLeftOpen, X } from "lucide-react";
import AuthPage from "./components/AuthPage";
import Sidebar from "./components/Sidebar";
import HomePage from "./components/HomePage";
import ClarifyPage from "./components/ClarifyPage";
import PricingPage from "./components/PricingPage";
import ProfilePage from "./components/ProfilePage";
import { initials } from "./components/Shared";
import ProjectWalkthrough from "./ProjectWalkthrough";
import { useAppController } from "./hooks/useAppController";

const WorkspacePage = lazy(() => import("./components/WorkspacePage"));

export default function App() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const {
    session,
    authMode,
    setAuthMode,
    projects,
    project,
    setProject,
    view,
    setView,
    loading,
    error,
    setError,
    topic,
    setTopic,
    questions,
    answers,
    setAnswers,
    lessonWidth,
    workspaceGridRef,
    resizeLesson,
    dragLesson,
    isFullscreen,
    workspaceRef,
    toggleFullscreen,
    helpOpen,
    setHelpOpen,
    helpText,
    setHelpText,
    messages,
    asking,
    ask,
    selectedCode,
    setSelectedCode,
    askAboutSelection,
    hintOpen,
    setHintOpen,
    sidebarOpen,
    setSidebarOpen,
    token,
    files,
    setFiles,
    activePath,
    openPaths,
    closeFile,
    draft,
    saveState,
    edit,
    flush,
    selectFile,
    logout,
    auth,
    openProject,
    startProject,
    setup,
    goHome,
    goPricing,
    goProfile,
    updateProfile,
    nextStep,
    step,
    steps,
  } = useAppController();
  if (!session)
    return (
      <AuthPage
        authMode={authMode}
        setAuthMode={setAuthMode}
        setError={setError}
        error={error}
        loading={loading}
        auth={auth}
      />
    );
  return (
    <div className={`app-shell${sidebarCollapsed ? " sidebar-collapsed" : ""}`} ref={workspaceRef}>
      <button
        className="mobile-menu"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        aria-label="Toggle navigation"
      >
        <Menu size={21} />
      </button>
      <Sidebar
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        onCollapse={() => setSidebarCollapsed(true)}
        view={view}
        projects={projects}
        project={project}
        session={session}
        goHome={goHome}
        goPricing={goPricing}
        goProfile={goProfile}
        openProject={openProject}
      />
      <main className={`main${view === "workspace" && project ? " workspace-main" : ""}`}>
        <header className="topbar">
          {sidebarCollapsed && (
            <button className="sidebar-expand icon-btn" onClick={() => setSidebarCollapsed(false)} aria-label="Show sidebar" aria-controls="app-sidebar" aria-expanded={false} title="Show sidebar">
              <PanelLeftOpen size={19} />
            </button>
          )}
          <div className="breadcrumbs">
            <span>YOUR WORKSPACE</span>
            <ChevronRight size={14} />
            <strong>
              {view === "home"
                ? "Overview"
                : view === "pricing"
                  ? "Pricing"
                : view === "profile"
                  ? "Profile"
                : view === "clarify"
                  ? "New learning path"
                  : view === "intro"
                    ? "Project tour"
                    : project?.title}
            </strong>
          </div>
          <div className="top-actions">
            <span className="top-status">
              <span /> YOUR LEARNING SPACE
            </span>
            <button className="avatar avatar-small profile-avatar-button" onClick={() => void goProfile()} aria-label="Open profile" title="Profile">
              {initials(session.user.name)}
            </button>
          </div>
        </header>
        {error && (
          <div className="global-error" role="alert">
            <span>{error}</span>
            <button onClick={() => setError("")} aria-label="Dismiss error">
              <X size={16} />
            </button>
          </div>
        )}
        {view === "home" && (
          <HomePage
            session={session}
            topic={topic}
            setTopic={setTopic}
            loading={loading}
            startProject={startProject}
            projects={projects}
            openProject={openProject}
          />
        )}
        {view === "pricing" && <PricingPage goHome={goHome} />}
        {view === "profile" && <ProfilePage user={session.user} projectCount={projects.length} updateProfile={updateProfile} goHome={goHome} goPricing={goPricing} logout={logout} />}
        {view === "clarify" && project && (
          <ClarifyPage
            project={project}
            goHome={goHome}
            questions={questions}
            answers={answers}
            setAnswers={setAnswers}
            loading={loading}
            setup={setup}
          />
        )}
        {view === "intro" && project && (
          <ProjectWalkthrough
            key={project.id}
            project={project}
            token={token}
            onBack={() => void goHome()}
            onStart={() => {
              try {
                localStorage.setItem(
                  `cosmium-tour-${session.user.id}-${project.id}`,
                  "seen",
                );
              } catch {
                /* Continue even when storage is unavailable. */
              }
              setView("workspace");
              window.scrollTo(0, 0);
            }}
          />
        )}
        {view === "workspace" && project && (
          <Suspense fallback={<div className="workspace-loading" role="status">Opening workspace…</div>}>
          <WorkspacePage
            project={project}
            goHome={goHome}
            saveState={saveState}
            flush={flush}
            files={files}
            setProject={setProject}
            setView={setView}
            isFullscreen={isFullscreen}
            toggleFullscreen={toggleFullscreen}
            setHelpOpen={setHelpOpen}
            helpOpen={helpOpen}
            messages={messages}
            asking={asking}
            ask={ask}
            helpText={helpText}
            setHelpText={setHelpText}
            selectedCode={selectedCode}
            setSelectedCode={setSelectedCode}
            askAboutSelection={askAboutSelection}
            workspaceGridRef={workspaceGridRef}
            lessonWidth={lessonWidth}
            setFiles={setFiles}
            token={token}
            setError={setError}
            activePath={activePath}
            openPaths={openPaths}
            closeFile={closeFile}
            selectFile={selectFile}
            draft={draft}
            edit={edit}
            dragLesson={dragLesson}
            resizeLesson={resizeLesson}
            steps={steps}
            step={step}
            hintOpen={hintOpen}
            setHintOpen={setHintOpen}
            loading={loading}
            nextStep={nextStep}
          />
          </Suspense>
        )}
      </main>
    </div>
  );
}
