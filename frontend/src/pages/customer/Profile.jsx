
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { profileApi } from "../../api/api";
function Profile() {
  const [isEditing, setIsEditing] = useState(false);
  const navigate = useNavigate();
  const [message, setMessage] = useState("");

  const [profile, setProfile] = useState(() => {
    const savedUser = JSON.parse(localStorage.getItem("user") || "{}");
    const savedProfile = JSON.parse(
      localStorage.getItem("customerProfile") || "{}"
    );

    return {
      name: savedProfile.name || savedUser.name || "",
      email: savedProfile.email || savedUser.email || "",
      phone: savedProfile.phone || savedUser.phone || "",
    };
  });

  const [formData, setFormData] = useState(profile);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleEdit = () => {
    setFormData(profile);
    setMessage("");
    setIsEditing(true);
  };

  const handleSave = async () => {
    try {
      await profileApi.updateProfile(formData);

      setProfile(formData);

      localStorage.setItem(
        "customerProfile",
        JSON.stringify(formData)
      );

      localStorage.setItem(
        "user",
        JSON.stringify(formData)
      );

      setIsEditing(false);
      setMessage("Profile updated successfully!");

      setTimeout(() => {
        navigate("/");
      }, 1500);
    } catch (error) {
      console.error("Backend profile update failed:", error);
      setMessage("Profile update failed. Please try again.");
    }
  };

  const handleCancel = () => {
    setFormData(profile);
    setMessage("");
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
