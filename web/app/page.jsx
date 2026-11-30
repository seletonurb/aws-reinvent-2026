import Catalog from './Catalog';

const HEADER_STYLE = { '--header-bg': '#000', '--header-position': 'relative', '--nav-link-color': '#fff' };

export default function Page() {
  return (
    <>
      <header id="aws-header-root" className="aws-header rf-n2s5i1" style={HEADER_STYLE}>
        <div className="header-container rf-n2s5i1">
          <div className="header-logo rf-n2s5i1">
            <a className="rf-n2s5i1" href="/">
              <img className="rf-n2s5i1" src="/vendor/reinvent-logo.svg" alt="AWS re:Invent" width="192" height="64" />
            </a>
          </div>
          <div className="header-actions rf-n2s5i1">
            <span className="action-link rf-n2s5i1">Offline event catalog</span>
          </div>
        </div>
      </header>

      <div id="rf-content" className="rfComp-canvas rf-workflow rf-accessibility">
        <div className="rfwf-body-content rf-workflow-body-content">
          <div className="page-builder-display-reset rf-accessibility">
            <div className="flex-box-section-full reinvent-session-catalog atomic atomic-element bg-color-[#0F141A]">
              <div className="flex-box-section-full-interior">
                <div className="flex-box-section">
                  <div className="flex-box-child rf-grid-layout-100">
                    <Catalog />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <footer className="aws-footer rf-1sq5jhf">
        <div className="aws-footer__container rf-1sq5jhf">
          <div className="aws-footer__row-2 rf-1sq5jhf">
            <div className="aws-footer__main-content-wrapper rf-1sq5jhf">
              <div className="aws-footer__logo rf-1sq5jhf">
                <img className="rf-1sq5jhf" src="/vendor/aws-logo-white.svg" alt="AWS" width="250" height="55" />
              </div>
            </div>
          </div>
          <div className="aws-footer__copyright rf-1sq5jhf">
            Personal offline copy of the AWS re:Invent 2026 event catalog. Not affiliated with AWS.
          </div>
        </div>
      </footer>
    </>
  );
}
