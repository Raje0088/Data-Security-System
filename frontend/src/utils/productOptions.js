import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import { base_url } from "../config/config";

/**
 * Fetches assigned product options [{ label, value }] for the active user.
 * Handles both Superadmin settings endpoint and normalized /users/search-by-user response.
 */
export async function fetchUserProductOptions(userId) {
  if (!userId) return [];

  if (userId === "SA") {
    const result = await axios.get(`${base_url}/setting/get-superadmin-product`);
    const list = result?.data?.result || result?.data?.data || [];
    return list
      .map((prod) => prod?.assign_product_name)
      .filter(Boolean)
      .map((name) => ({ label: name, value: name }));
  }

  const result = await axios.get(`${base_url}/users/search-by-user/${userId}`);
  const userObj = result?.data?.data || result?.data?.result || null;
  const assignProduct = Array.isArray(userObj?.assignProduct)
    ? userObj.assignProduct
    : [];

  return assignProduct
    .map((item) => {
      const label = typeof item === "string" ? item : item?.label || item?.value;
      const value = typeof item === "string" ? item : item?.value || item?.label;
      return label ? { label, value } : null;
    })
    .filter(Boolean);
}

/**
 * Lazily fetches user product options only when triggered (e.g. on dropdown click),
 * caching the result per userId without fetching on initial page mount.
 */
export function useLazyProductOptions(userId, { asStrings = false } = {}) {
  const [options, setOptions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const optionsRef = useRef([]);
  const loadedUserRef = useRef("");
  const inFlightRef = useRef(null);

  useEffect(() => {
    loadedUserRef.current = "";
    inFlightRef.current = null;
    optionsRef.current = [];
    setOptions([]);
  }, [userId]);

  const ensureLoaded = useCallback(async () => {
    if (!userId) return [];
    if (loadedUserRef.current === userId) return optionsRef.current;
    if (inFlightRef.current) return inFlightRef.current;

    setIsLoading(true);
    inFlightRef.current = fetchUserProductOptions(userId)
      .then((list) => {
        const formatted = asStrings ? list.map((item) => item.label) : list;
        optionsRef.current = formatted;
        setOptions(formatted);
        loadedUserRef.current = userId;
        return formatted;
      })
      .catch((err) => {
        console.log("internal error", err);
        return [];
      })
      .finally(() => {
        inFlightRef.current = null;
        setIsLoading(false);
      });

    return inFlightRef.current;
  }, [userId, asStrings]);

  return [options, ensureLoaded, isLoading];
}
