import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { profileApi } from "../../api/api";
import { useAuth } from "../../context/AuthContext";

function Profile() {
  const [isEditing, setIsEditing] = useState(false);
  const navigate = useNavigate();
  const { profile: authProfile, updateProfile: updateAuthProfile } = useAuth();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [profile, setProfile] = useState(() => {
    const savedProfile = JSON.parse(localStorage.getItem("customerProfile") || "{}");
    const savedUser = JSON.parse(localStorage.getItem("userProfile") || localStorage.getItem("user") || "{}");

    return {
      name: savedProfile.name || savedUser.name || authProfile?.name || "",
      email: savedProfile.email || savedUser.email || authProfile?.email || "",
      phone: savedProfile.phone || savedUser.phone || "",
    };
  });

  const [formData, setFormData] = useState(profile);

  useEffect(() => {
    if (!localStorage.getItem("token")) return;
    let mounted = true;
    profileApi.getProfile()
      .then((data) => {
        if (!mounted || !data) return;
        const synced = {
          name: data.fullName || profile.name || "",
          email: data.email || profile.email || "",
          phone: data.phone || profile.phone || "",
        };
        setProfile(synced);
        setFormData(synced);
        localStorage.setItem("customerProfile", JSON.stringify(synced));
      })
      .catch(() => {
        // Keep local profile fallback
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleEdit = () => {
    setFormData(profile);
    setMessage("");
    setError("");
    setIsEditing(true);
  };

  const handleSave = async () => {
    setMessage("");
    setError("");
    try {
      if (localStorage.getItem("token")) {
        await profileApi.updateProfile({
          fullName: formData.name.trim(),
          phone: formData.phone.trim(),
        });
      }

      setProfile(formData);
      localStorage.setItem("customerProfile", JSON.stringify(formData));
      localStorage.setItem("user", JSON.stringify(formData));
      if (authProfile) {
        updateAuthProfile({ ...authProfile, name: formData.name.trim() || authProfile.name });
      }

      setIsEditing(false);
      setMessage("Profile updated successfully!");

      setTimeout(() => {
        navigate("/");
      }, 1500);
    } catch (err) {
      console.error("Backend profile update failed:", err);
      setError(err?.message || "Profile update failed. Please try again.");
    }
  };

  const handleCancel = () => {
    setFormData(profile);
    setMessage("");
    setError("");
    setIsEditing(false);
  };

  return (
    <div className="profile-container">
      <div className="profile-card">

        <div className="profile-header">
          <div className="profile-avatar">
            {profile.name
              ? profile.name.charAt(0).toUpperCase()
              : "U"}
          </div>

          <h2>My Profile</h2>
          <p>Manage your personal information</p>
        </div>

        {message && (
          <div className="success-message">
            {message}
          </div>
        )}

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        <div className="profile-details">

          <div className="profile-field">
            <label>Full Name</label>
            {isEditing ? (
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter your name"
              />
            ) : (
              <p>{profile.name || "Not provided"}</p>
            )}
          </div>

          <div className="profile-field">
            <label>Email Address</label>
            {isEditing ? (
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter your email"
                disabled={Boolean(localStorage.getItem("token"))}
              />
            ) : (
              <p>{profile.email || "Not provided"}</p>
            )}
          </div>

          <div className="profile-field">
            <label>Phone Number</label>
            {isEditing ? (
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="Enter your phone number"
              />
            ) : (
              <p>{profile.phone || "Not provided"}</p>
            )}
          </div>

        </div>

        <div className="profile-actions">
          {isEditing ? (
            <>
              <button
                className="save-btn"
                onClick={handleSave}
              >
                Save Changes
              </button>

              <button
                className="cancel-btn"
                onClick={handleCancel}
              >
                Cancel
              </button>
            </>
          ) : (
            <button
              className="edit-btn"
              onClick={handleEdit}
            >
              Edit Profile
            </button>
          )}
        </div>

      </div>
    </div>
  );
}

export default Profile;
