/**
 * Checkin HMS — Data Structures & Algorithms Engine
 * Provides Trie autocomplete, Interval overlap detection, Min-Heap priority queue,
 * Directed Graph cycle detection for staff hierarchy, Merge Sort, and LRU Cache.
 */

export class PrefixTrie {
  constructor() {
    this.root = { children: new Map(), items: [] };
  }

  insert(key, item) {
    const normalized = String(key || "").toLowerCase().trim();
    if (!normalized) return;
    let node = this.root;
    for (const ch of normalized) {
      if (!node.children.has(ch)) {
        node.children.set(ch, { children: new Map(), items: [] });
      }
      node = node.children.get(ch);
      if (node.items.length < 12) node.items.push(item);
    }
  }

  search(prefix) {
    const normalized = String(prefix || "").toLowerCase().trim();
    if (!normalized) return [];
    let node = this.root;
    for (const ch of normalized) {
      if (!node.children.has(ch)) return [];
      node = node.children.get(ch);
    }
    return node.items;
  }
}

export class IntervalScheduler {
  /**
   * Checks if [startA, endA) overlaps [startB, endB)
   */
  static overlaps(startA, endA, startB, endB) {
    return new Date(startA) < new Date(endB) && new Date(endA) > new Date(startB);
  }

  /**
   * Filters available rooms for a date range in O(R + B)
   */
  static getAvailableRooms(rooms, reservations, checkIn, checkOut) {
    const busyRoomIds = new Set();
    for (const res of reservations) {
      if (res.ReservationStatus === "Cancelled") continue;
      if (this.overlaps(checkIn, checkOut, res.CheckInDate, res.CheckOutDate)) {
        busyRoomIds.add(Number(res.RoomID));
      }
    }
    return rooms.filter((r) => r.RoomStatus !== "Maintenance" && !busyRoomIds.has(Number(r.RoomID)));
  }
}

export class PriorityQueue {
  constructor(comparator = (a, b) => a.priority - b.priority) {
    this.heap = [];
    this.compare = comparator;
  }

  push(item) {
    this.heap.push(item);
    this._bubbleUp(this.heap.length - 1);
  }

  pop() {
    if (this.heap.length === 0) return null;
    const top = this.heap[0];
    const end = this.heap.pop();
    if (this.heap.length > 0) {
      this.heap[0] = end;
      this._sinkDown(0);
    }
    return top;
  }

  toArray() {
    const copy = new PriorityQueue(this.compare);
    copy.heap = [...this.heap];
    const out = [];
    while (copy.heap.length) out.push(copy.pop());
    return out;
  }

  _bubbleUp(idx) {
    while (idx > 0) {
      const parent = Math.floor((idx - 1) / 2);
      if (this.compare(this.heap[idx], this.heap[parent]) >= 0) break;
      [this.heap[idx], this.heap[parent]] = [this.heap[parent], this.heap[idx]];
      idx = parent;
    }
  }

  _sinkDown(idx) {
    const len = this.heap.length;
    while (true) {
      let smallest = idx;
      const left = 2 * idx + 1;
      const right = 2 * idx + 2;
      if (left < len && this.compare(this.heap[left], this.heap[smallest]) < 0) smallest = left;
      if (right < len && this.compare(this.heap[right], this.heap[smallest]) < 0) smallest = right;
      if (smallest === idx) break;
      [this.heap[idx], this.heap[smallest]] = [this.heap[smallest], this.heap[idx]];
      idx = smallest;
    }
  }
}

export class OrgGraph {
  constructor(staffList = []) {
    this.adj = new Map();
    for (const s of staffList) {
      this.adj.set(Number(s.StaffID), s.SupervisorID ? Number(s.SupervisorID) : null);
    }
  }

  wouldCreateCycle(staffId, newSupervisorId) {
    if (!newSupervisorId) return false;
    let curr = Number(newSupervisorId);
    const target = Number(staffId);
    const visited = new Set();
    while (curr) {
      if (curr === target) return true;
      if (visited.has(curr)) return true;
      visited.add(curr);
      curr = this.adj.get(curr) || null;
    }
    return false;
  }
}

export function mergeSort(arr, compareFn) {
  if (arr.length <= 1) return arr;
  const mid = Math.floor(arr.length / 2);
  const left = mergeSort(arr.slice(0, mid), compareFn);
  const right = mergeSort(arr.slice(mid), compareFn);
  const merged = [];
  let i = 0, j = 0;
  while (i < left.length && j < right.length) {
    if (compareFn(left[i], right[j]) <= 0) merged.push(left[i++]);
    else merged.push(right[j++]);
  }
  return merged.concat(left.slice(i)).concat(right.slice(j));
}

export class LRUCache {
  constructor(capacity = 20) {
    this.capacity = capacity;
    this.map = new Map();
  }
  get(key) {
    if (!this.map.has(key)) return null;
    const val = this.map.get(key);
    this.map.delete(key);
    this.map.set(key, val);
    return val;
  }
  set(key, val) {
    if (this.map.has(key)) this.map.delete(key);
    else if (this.map.size >= this.capacity) {
      const oldestKey = this.map.keys().next().value;
      this.map.delete(oldestKey);
    }
    this.map.set(key, val);
  }
}
