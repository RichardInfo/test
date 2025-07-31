export function getUpdatedFields(obj1, obj2) {
    const changes = {};
  
    for (const key in obj2) {
      const val1 = obj1[key];
      const val2 = obj2[key];
  
      const val2IsNullOrEmpty = val2 === null || val2 === "";
  
      if (!obj1.hasOwnProperty(key)) {
        changes[key] = { type: "created", newValue: val2 };
      } else if (
        typeof val2 === 'object' &&
        val2 !== null &&
        typeof val1 === 'object' &&
        val1 !== null &&
        !Array.isArray(val2) &&
        !Array.isArray(val1)
      ) {
        const nestedChanges = getUpdatedFields(val1, val2);
        if (Object.keys(nestedChanges).length > 0) {
          changes[key] = { type: "updated", changes: nestedChanges };
        }
      } else if (Array.isArray(val1) && Array.isArray(val2)) {
        if (JSON.stringify(val1) !== JSON.stringify(val2)) {
          if (val2IsNullOrEmpty) {
            changes[key] = {
              type: "deleted",
              oldValue: val1,
              newValue: val2
            };
          } else {
            changes[key] = {
              type: "updated",
              oldValue: val1,
              newValue: val2
            };
          }
        }
      } else if (val2IsNullOrEmpty && val1 !== val2) {
        changes[key] = {
          type: "deleted",
          oldValue: val1,
          newValue: val2
        };
      } else if (val1 !== val2) {
        changes[key] = {
          type: "updated",
          oldValue: val1,
          newValue: val2
        };
      }
    }
  
    for (const key in obj1) {
      if (!obj2.hasOwnProperty(key)) {
        changes[key] = {
          type: "deleted",
          oldValue: obj1[key],
          newValue: undefined
        };
      }
    }
  
    return changes;
  }
  
export function isModified(obj1, obj2){
    const changes = getUpdatedFields(obj1, obj2);
    return Object.keys(changes).length > 0;
  }
  

export function revertChanges(updated, changes) {

  
    return applyRevert(updated, changes);
  }
  

  function deepClone(obj) {
    if (typeof structuredClone === 'function') {
      return structuredClone(obj);
    }
    return JSON.parse(JSON.stringify(obj));
  }

  function applyRevert(obj, changeMap) {
    const result = Array.isArray(obj) ? [...obj] : { ...obj };

    for (const key in changeMap) {
      const change = changeMap[key];

      if (!change || typeof change !== "object" || !change.type) continue;

      switch (change.type) {
        case "updated":
          if (change.changes) {
            // Nested update
            const sub = obj?.[key] ?? {};
            result[key] = applyRevert(sub, change.changes);
          } else {
            result[key] = deepClone(change.oldValue);
          }
          break;

        case "created":
          delete result[key];
          break;

        case "deleted":
          result[key] = deepClone(change.oldValue);
          break;

        default:
          console.warn(`Unknown change type: ${change.type}`);
      }
    }

    return result;
  }
  /* TO TEST
  const original = {
    user: {
      id: 1,
      name: "Alice",
      address: {
        city: "Paris",
        zip: "75000",
        geo: {
          lat: 48.8566,
          lng: 2.3522
        }
      },
      preferences: {
        theme: "light",
        notifications: {
          email: true,
          sms: false
        }
      }
    },
    roles: ["user", "editor"],
    isActive: true
  };
  
  const updated = {
    user: {
      id: 1,
      name: "Alice Dupont", // updated name
      address: {
        city: "",
        zip: "75001", // updated zip
        type:"Appartement",
        geo: {
          lat: 48.8566,
          lng: 2.3600 // updated lng
        }
      },
      preferences: {
        theme: "dark", // updated theme
        notifications: {
          email: true,
          sms: false
        }
      }
    },
    roles: ["user", "admin"], // changed role
    isActive: false, // updated boolean
    lastLogin: "2025-07-09T08:00:00Z" // new field
  };
  
  const changes = getUpdatedFields(original, updated);
  console.log(JSON.stringify(changes, null, 2));
  console.log(isModified(original,updated));
  console.log(isModified(original,original));
  
  console.log(isModified(original, revertChanges(updated,changes)))
  */