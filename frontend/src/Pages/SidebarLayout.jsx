import React, { useState, useContext, useMemo } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  MdKeyboardDoubleArrowLeft,
  MdKeyboardDoubleArrowRight,
} from "react-icons/md";
import { RiLogoutCircleRLine } from "react-icons/ri";
import { AuthContext } from "../context-api/AuthContext";
import { base_url } from "../config/config";
import { NAV_ITEMS } from "../config/navigation";
import { canAccessModule } from "../utils/rbac";
import styles from "./SidebarLayout.module.css";

/**
 * Left-sidebar layout shell for standalone routes (e.g. /client-page, /userpage, /search-client).
 *
 * Why this exists: Dashboard.jsx embeds its own <nav> sidebar and only renders
 * internal dashboard views. Wrapping standalone pages here gives them the same
 * dark ERP sidebar without modifying Dashboard.jsx or ClientPage.jsx.
 */
const SidebarLayout = ({ children }) => {
  const [navExpanded, setNavExpanded] = useState(false);
  const { userLoginId, setUserLoginId } = useContext(AuthContext);
  const location = useLocation();
  const navigate = useNavigate();

  const visibleNavItems = useMemo(
    () =>
      NAV_ITEMS.filter(
        (item) => !item.moduleKey || canAccessModule(userLoginId, item.moduleKey)
      ),
    [userLoginId]
  );

  const handleLogout = async () => {
    try {
      await axios.post(
        `${base_url}/auth/logout`,
        { userLoginId },
        { withCredentials: true, headers: { "Content-Type": "application/json" } }
      );
      setUserLoginId(null);
    } catch (err) {
      console.log("internal error", err);
    }
    navigate("/login");
  };

  return (
    <div className={styles.shell}>
      <nav
        className={`${styles.nav} ${navExpanded ? styles.navExpanded : styles.navCollapsed
          }`}
      >
        <div className={styles.navToggleRow}>
          {navExpanded && <span className={styles.navMenuLabel}>Menu</span>}
          <button
            type="button"
            className={styles.navToggleBtn}
            onClick={() => setNavExpanded((prev) => !prev)}
            title={navExpanded ? "Collapse" : "Expand"}
          >
            {navExpanded ? (
              <MdKeyboardDoubleArrowLeft />
            ) : (
              <MdKeyboardDoubleArrowRight />
            )}
          </button>
        </div>

        {visibleNavItems.map((navItem) => {
          const NavIcon = navItem.Icon;
          const isActive = location.pathname === navItem.to;
          return (
            <Link
              key={navItem.id}
              to={navItem.to}
              className={`${styles.navItem} ${isActive ? styles.navItemActive : ""
                }`}
              title={navItem.label}
            >
              <span className={styles.navItemIcon}>
                <NavIcon />
              </span>
              {navExpanded && (
                <span className={styles.navItemLabel}>{navItem.label}</span>
              )}
            </Link>
          );
        })}

        <div className={styles.navSpacer} />

        <button
          type="button"
          className={styles.navItem}
          onClick={handleLogout}
          title="Logout"
        >
          <span className={styles.navItemIcon}>
            <RiLogoutCircleRLine style={{ color: "var(--erp-danger)" }} />
          </span>
          {navExpanded && (
            <span
              className={styles.navItemLabel}
              style={{ color: "var(--erp-danger)" }}
            >
              Logout
            </span>
          )}
        </button>
      </nav>

      <main className={styles.mainArea}>{children}</main>
    </div>
  );
};

export default SidebarLayout;
