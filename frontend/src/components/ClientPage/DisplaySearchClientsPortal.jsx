import React, { useEffect, useState, useRef, useContext } from "react";
import ReactDOM from "react-dom";
import { IoMdClose } from "react-icons/io";
import styles from "./DisplaySearchClientsPortal.module.css";
import { AuthContext } from "../../context-api/AuthContext";

const DisplaySearchClientsPortal = ({
  onAllSearchClientData,
  onClose,
  onClientIdClick,
}) => {
  const { userLoginId } = useContext(AuthContext);
  const handleClose = useRef();
  const [itemPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const totalCount = onAllSearchClientData?.totalCount || 0;
  const totalPage = Math.max(1, Math.ceil(totalCount / itemPerPage));

  const indexOfLastItem = currentPage * itemPerPage;
  const indexOfFirstItem = indexOfLastItem - itemPerPage;
  const paginateAllSearchData = (onAllSearchClientData?.result || []).slice(
    indexOfFirstItem,
    indexOfLastItem
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [onAllSearchClientData]);

  const goToNext = () => {
    setCurrentPage((prev) => Math.min(prev + 1, totalPage));
  };
  const goToPrev = () => {
    setCurrentPage((prev) => Math.max(prev - 1, 1));
  };

  useEffect(() => {
    const handleOutsideClose = (e) => {
      if (handleClose.current && !handleClose.current.contains(e.target)) {
        onClose();
      }
    };
    document.addEventListener("mousedown", handleOutsideClose);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClose);
    };
  }, [onClose]);

  return ReactDOM.createPortal(
    <div className={styles.overlay}>
      <div className={styles.content} ref={handleClose}>
        <div className={styles.header}>
          <div className={styles.titleWrap}>
            <h2>Matching Clients</h2>
            <span className={styles.countBadge}>{totalCount}</span>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close"
          >
            <IoMdClose />
          </button>
        </div>

        {totalCount > 0 ? (
          <div className={styles["table-wrapper"]}>
            <table className={styles.tables}>
              <thead>
                <tr>
                  <th>SrNo</th>
                  <th>Client Id</th>
                  <th>Name</th>
                  <th>Business Name</th>
                  <th>Mobile</th>
                  <th>Email</th>
                  <th>Address</th>
                  <th>District</th>
                  <th>State</th>
                </tr>
              </thead>
              <tbody>
                {paginateAllSearchData.map((data, idx) => {
                  const canView =
                    data.isView === true ||
                    userLoginId?.userId === "SA" ||
                    userLoginId?.roleType === "Superadmin" ||
                    userLoginId?.roleType === "Admin";
                  return (
                    <tr key={data.client_id || idx}>
                      <td>{data.client_serial_no_id}</td>
                      <td>
                        <button
                          type="button"
                          className={styles.clientIdBtn}
                          disabled={!canView}
                          onClick={
                            canView
                              ? () => {
                                onClientIdClick(data.client_id);
                                onClose();
                              }
                              : undefined
                          }
                        >
                          {data.client_id}
                        </button>
                      </td>
                      <td>{data.client_name_db}</td>
                      <td>{data.optical_name1_db}</td>
                      <td className={!canView ? styles.blur : ""}>
                        {data.mobile_1_db}
                      </td>
                      <td className={!canView ? styles.blur : ""}>
                        {data.email_1_db}
                      </td>
                      <td className={!canView ? styles.blur : ""}>
                        {data.address_1_db}
                      </td>
                      <td>{data.district_db}</td>
                      <td>{data.state_db}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className={styles.emptyState}>No Record Found In CLIENT DB</div>
        )}

        <div className={styles.btn}>
          <button type="button" onClick={goToPrev} disabled={currentPage === 1}>
            Prev
          </button>
          <p>
            Page {currentPage} of {totalPage}
          </p>
          <button
            type="button"
            onClick={goToNext}
            disabled={totalPage === currentPage}
          >
            Next
          </button>
        </div>
      </div>
    </div>,
    document.getElementById("extra-request-portal")
  );
};

export default DisplaySearchClientsPortal;
