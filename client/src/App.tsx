import { lazy, Suspense, useState } from "react";
import { ChevronRight, CreditCard, Menu, Settings2, ShieldCheck, Sparkles, X } from "lucide-react";
import AuthPage from "./components/AuthPage";
import Sidebar from "./components/Sidebar";
import HomePage from "./components/HomePage";
import ClarifyPage from "./components/ClarifyPage";
import CreationOverlay from "./components/CreationOverlay";
import PricingPage from "./components/PricingPage";
import ProfilePage from "./components/ProfilePage";
import { Logo, initials } from "./components/Shared";
import ProjectWalkthrough from "./ProjectWalkthrough";
import { useAppController } from "./hooks/useAppController";

const WorkspacePage = lazy(() => import("./components/WorkspacePage"));

export default function App() {
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileSection, setProfileSection] = useState<"account" | "subscription">("account");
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
    goAdmin,
    refreshSessionUser,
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
        pendingVerificationEmail={pendingVerificationEmail}
        cancelVerification={() => setPendingVerificationEmail(null)}
        resendVerification={resendVerification}
      />
    );
  return (
    <div className="app-shell app-topnav-layout" ref={workspaceRef}>
      <Sidebar
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        onCollapse={() => setSidebarOpen(false)}
        view={view}
        projects={projects}
        project={project}
        session={session}
        goHome={goHome}
        goPricing={goPricing}
        goAdmin={goAdmin}
        goProfile={async (section = "account") => { setSidebarOpen(false); setProfileSection(section); setProfileOpen(true); }}
        openProject={openProject}
      />
      <main className={`main${view === "workspace" && project ? " workspace-main" : ""}`}>
        <header className="topbar app-topnav">
          <div className="app-topnav-left">
            <button
              className="mobile-menu-inline icon-btn"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label="Toggle navigation"
            >
              <Menu size={20} />
            </button>
            <button className="app-topnav-logo" onClick={() => void goHome()} aria-label="Go to Overview">
              <Logo />
            </button>
            {(view === "clarify" || view === "intro" || view === "workspace") && project && (
              <div className="breadcrumbs">
                <ChevronRight size={14} />
                <strong>
                  {view === "clarify" ? "New learning path" : view === "intro" ? "Project tour" : project.title}
                </strong>
              </div>
            )}
          </div>
          <nav className="app-topnav-links" aria-label="Primary navigation">
            <button className={view === "home" ? "active" : ""} onClick={() => void goHome()}>
              Overview
            </button>
            <button className={view === "pricing" ? "active" : ""} onClick={() => void goPricing()}>
              <CreditCard size={14} /> Pricing
            </button>
            {session.user.role === "ADMIN" && (
              <button onClick={() => void goAdmin()}>
                <ShieldCheck size={14} /> Admin
              </button>
            )}
          </nav>
          <div className="top-actions">
            <button
              className="top-credits-pill"
              onClick={() => { setProfileSection("subscription"); setProfileOpen(true); }}
              title="View credits & subscription"
            >
              <Sparkles size={13} />
              <span>{(session.user.creditsBalance ?? 200).toLocaleString()} credits</span>
              <small>{(session.user.plan ?? "FREE").toLowerCase()}</small>
            </button>
            <button className="top-profile-button" onClick={() => { setProfileSection("account"); setProfileOpen(true); }} aria-label="Open profile settings" title="Profile settings">
              <span className="avatar top-profile-avatar" aria-hidden="true">{initials(session.user.name)}</span>
              <span className="top-profile-label">{session.user.name.split(" ")[0]}</span>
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
        {view === "home" && (
          <HomePage
            session={session}
            topic={topic}
            setTopic={setTopic}
            loading={loading}
            startProject={startProject}
            projects={projects}
            openProject={openProject}
            deleteProject={deleteProject}
            goPricing={goPricing}
          />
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
      {profileOpen && <ProfilePage user={session.user} token={token} initialSection={profileSection} updateProfile={updateProfile} goPricing={goPricing} logout={logout} onClose={() => setProfileOpen(false)} />}
      {creationStage && <CreationOverlay stage={creationStage} topic={creationStage === "questions" ? topic : project?.topic || ""} />}
    </div>
  );
}
