import { lazy, Suspense, useEffect, useState } from "react";
import { ChevronRight, Menu, PanelLeftOpen, Settings2, X } from "lucide-react";
import AuthPage from "./components/AuthPage";
import Sidebar from "./components/Sidebar";
import HomePage from "./components/HomePage";
import KnowledgePanel from "./components/KnowledgePanel";
import ClarifyPage from "./components/ClarifyPage";
import CreationOverlay from "./components/CreationOverlay";
import PricingPage from "./components/PricingPage";
import ProfilePage from "./components/ProfilePage";
import { initials } from "./components/Shared";
import ProjectWalkthrough from "./ProjectWalkthrough";
import { useAppController } from "./hooks/useAppController";

const WorkspacePage = lazy(() => import("./components/WorkspacePage"));

export default function App() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileSection, setProfileSection] = useState<"account" | "subscription" | "notifications">("account");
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
    creationStage,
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
    pendingVerificationEmail,
    setPendingVerificationEmail,
    resendVerification,
    openProject,
    deleteProject,
    startProject,
    setup,
    goHome,
    goPricing,
    goKnowledge,
    goAdmin,
    refreshSessionUser,
    updateProfile,
    nextStep,
    step,
    steps,
  } = useAppController();
  const signedIn = Boolean(session);
  const [showWorkspace, setShowWorkspace] = useState(signedIn);
  useEffect(() => {
    if (!signedIn) { setShowWorkspace(false); return; }
    if (showWorkspace) return;
    const timer = window.setTimeout(() => setShowWorkspace(true), 650);
    return () => clearTimeout(timer);
  }, [signedIn, showWorkspace]);
  return <>
    {(!session || !showWorkspace) && <AuthPage success={signedIn}
        authMode={authMode}
        setAuthMode={setAuthMode}
        setError={setError}
        error={error}
        loading={loading}
        auth={auth}
        pendingVerificationEmail={pendingVerificationEmail}
        cancelVerification={() => setPendingVerificationEmail(null)}
        resendVerification={resendVerification}
      />}
    {session && <div inert={!showWorkspace} className={`app-shell${view !== "home" && sidebarCollapsed ? " sidebar-collapsed" : ""}`} ref={workspaceRef}>
      {view === "home" ? <HomePage user={session.user} token={token} projects={projects} topic={topic} setTopic={setTopic}
        loading={loading} startProject={startProject} openProject={openProject} deleteProject={deleteProject}
        onAccount={section => { setProfileSection(section); setProfileOpen(true); }} onLogout={logout} /> : <>
      <button
        className="mobile-menu"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        aria-label="Toggle navigation" aria-controls="app-sidebar" aria-expanded={sidebarOpen}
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
        goKnowledge={goKnowledge}
        goAdmin={goAdmin}
        goProfile={async (section = "account") => { setSidebarOpen(false); setProfileSection(section); setProfileOpen(true); }}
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
              {view === "pricing"
                  ? "Pricing"
                : view === "knowledge"
                  ? "Knowledge base"
                : view === "clarify"
                  ? "New learning path"
                  : view === "intro"
                    ? "Project tour"
                    : project?.title}
            </strong>
          </div>
          <div className="top-actions">
            <button className="top-profile-button" onClick={() => setProfileOpen(true)} aria-label="Open profile settings" title="Profile settings">
              <span className="avatar top-profile-avatar" aria-hidden="true">{initials(session.user.name)}</span>
              <span className="top-profile-label">Profile</span>
              <Settings2 className="top-profile-icon" size={15} aria-hidden="true" />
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
        {view === "knowledge" && (session.user.role === "ADMIN" || session.user.plan === "SCHOLAR" || session.user.plan === "MASTER") && (
          <div className="knowledge-page content-width">
            <h1>Knowledge base</h1>
            <p>Manage the documents and repositories your tutor can use.</p>
            <KnowledgePanel
              token={token}
              user={session.user}
              onUseTopic={(nextTopic) => { setTopic(nextTopic); void goHome(); }}
              onUpgrade={() => void goPricing()}
            />
          </div>
        )}
        {view === "pricing" && (
          <PricingPage
            goHome={goHome}
            token={token}
            currentPlan={session.user.plan}
            onPaymentSuccess={refreshSessionUser}
          />
        )}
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
      </>}
      {view === "home" && error && <div className="dash-error" role="alert">{error} <button onClick={() => setError("")} aria-label="Dismiss error"><X size={16} /></button></div>}
      {profileOpen && <ProfilePage user={session.user} token={token} initialSection={profileSection} updateProfile={updateProfile} goPricing={goPricing} logout={logout} onClose={() => setProfileOpen(false)} />}
      {creationStage && <CreationOverlay stage={creationStage} topic={creationStage === "questions" ? topic : project?.topic || ""} />}
    </div>}
  </>;
}
