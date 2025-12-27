import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { isEmpty } from "../Utils.js";
import FollowHandler from "./FollowHandler.js";

const FriendsHint = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [playOnce, setPlayOnce] = useState(true);
  const [friendsHint, setFriendsHint] = useState([]);
  const userData = useSelector((state) => state.userReducer);
  const usersData = useSelector((state) => state.usersReducer);

  useEffect(() => {
    const notFriendList = () => {
      const usersArray = Object.values(usersData);
      const array = [];
      usersArray.forEach((user) => {
        if (user._id !== userData._id && user.followers && !user.followers.includes(userData._id)) {
          array.push(user._id);
        }
      });
      array.sort(() => 0.5 - Math.random());
      if (window.innerHeight > 780) {
        array.length = 5;
      } else if (window.innerHeight > 720) {
        array.length = 4;
      } else if (window.innerHeight > 615) {
        array.length = 3;
      } else if (window.innerHeight > 540) {
        array.length = 1;
      } else {
        array.length = 0;
      }
      setFriendsHint(array);
    };

    if (playOnce && !isEmpty(usersData) && !isEmpty(userData._id)) {
      notFriendList();
      setIsLoading(false);
      setPlayOnce(false);
    }
  }, [usersData, userData, playOnce]);

  return (
    <div className="get-friends-container">
      <h4>Suggestions</h4>
      {isLoading ? (
        <div className="icon">
          <i className="fas fa-spinner fa-pulse"></i>
        </div>
      ) : (
        <ul>
          {friendsHint &&
            friendsHint.map((userId) => {
              const userToSuggest = Object.values(usersData).find((user) => user._id === userId);
              if (userToSuggest) {
                return (
                  <li className="user-hint" key={userId}>
                    <img src={userToSuggest.picture} alt="user-pic" />
                    <p>{userToSuggest.pseudo}</p>
                    <FollowHandler
                      idToFollow={userToSuggest._id}
                      type={"suggestion"}
                    />
                  </li>
                );
              }
              return null;
            })}
        </ul>
      )}
    </div>
  );
};

export default FriendsHint;
