import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.js";
import "./styles/index.scss";
import { Provider } from "react-redux";
import { createStore, applyMiddleware, compose } from "redux";
import { thunk } from "redux-thunk";
import rootReducer from "./reducers/index.js";
import { getUsers } from "./actions/users.actions.js";
import { getPosts } from "./actions/post.actions.js";
import { BrowserRouter } from "react-router-dom";
import axios from "axios";

const composeEnhancers = window.__REDUX_DEVTOOLS_EXTENSION_COMPOSE__ || compose;

// Set withCredentials to true for all axios requests
axios.defaults.withCredentials = true;

const store = createStore(
  rootReducer,
  composeEnhancers(applyMiddleware(thunk))
);

store.dispatch(getUsers());
store.dispatch(getPosts(5)); // Charge les 5 premiers posts au démarrage

const root = createRoot(document.getElementById("root"));

root.render(
  <React.StrictMode>
    <BrowserRouter>
      <Provider store={store}>
        <App />
      </Provider>
    </BrowserRouter>
  </React.StrictMode>
);
