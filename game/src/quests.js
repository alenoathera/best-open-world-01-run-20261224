export function createQuestManager() {
  const npcs = [
    {
      id: 'vance',
      name: 'Harbormaster Vance',
      role: 'Port Dispatcher',
      x: 970,
      y: 2685,
      coat: '#1d4ed8',
      greeting: 'Fog is rolling in. Keep the lighthouse lantern lit!',
    },
    {
      id: 'mara',
      name: 'Keeper Mara',
      role: 'Lighthouse Tender',
      x: 640,
      y: 2910,
      coat: '#b45309',
      greeting: 'Clean oil arrives right on tide. Take these salt crates north!',
    },
    {
      id: 'pip',
      name: 'Horologist Pip',
      role: 'Clockmaker',
      x: 1365,
      y: 1525,
      coat: '#7c3aed',
      greeting: 'My clock chimes are steady—help Bram get his brass gear east.',
    },
    {
      id: 'bram',
      name: 'Miller Bram',
      role: 'Oakhill Miller',
      x: 2740,
      y: 1810,
      coat: '#15803d',
      greeting: 'The ridge gate just opened! Carry the sun-grain up to Crownspire.',
    },
    {
      id: 'sol',
      name: 'Warden Sol',
      role: 'Summit Keeper',
      x: 3825,
      y: 635,
      coat: '#be123c',
      greeting: 'You mastered every valley road. Sundrift Post salutes you!',
    },
  ];

  const tasks = [
    {
      id: 'task-1',
      index: 1,
      title: 'Lantern Oil to Gullpoint Lighthouse',
      fromNpcId: 'vance',
      targetNpcId: 'mara',
      landmarkId: 'gullpoint-lighthouse',
      reward: 35,
      hint: 'Follow the coastal trail southwest · Reward: 35 coins',
      unlockText: null,
    },
    {
      id: 'task-2',
      index: 2,
      title: 'Sea-Salt Crates to Bellcrest Clock Tower',
      fromNpcId: 'mara',
      targetNpcId: 'pip',
      landmarkId: 'bellcrest-clocktower',
      reward: 50,
      hint: 'North paved highway via Brineport Crossroads · Unlocks Turbo Boiler',
      unlockText: 'Turbo Boiler Installed! Trike top speed boosted.',
    },
    {
      id: 'task-3',
      index: 3,
      title: 'Brass Escapement to Oakhill Windmill',
      fromNpcId: 'pip',
      targetNpcId: 'bram',
      landmarkId: 'oakhill-windmill',
      reward: 65,
      hint: 'Safe Archstone Bridge east vs muddy Mossfen shortcut · Unlocks Ridge Gate',
      unlockText: 'Highcrown Ridge Gate Unlocked!',
    },
    {
      id: 'task-4',
      index: 4,
      title: 'Sun-Grain Offering to Crownspire Summit',
      fromNpcId: 'bram',
      targetNpcId: 'sol',
      landmarkId: 'crownspire-stones',
      reward: 90,
      hint: 'Climb the Highcrown switchbacks northeast · Final valley contract',
      unlockText: 'Master Courier Rank Achieved! Valley routes mastered.',
    },
  ];

  const discoveries = [
    { id: 'tidepool-arch', name: 'Tidepool Arch', x: 380, y: 2420, reward: 20, found: false },
    { id: 'sunken-waystone', name: 'Sunken Waystone', x: 2080, y: 2520, reward: 20, found: false },
    { id: 'ranger-lookout', name: 'Ranger Lookout', x: 1480, y: 520, reward: 20, found: false },
    { id: 'timber-overlook', name: 'Timber Span Overlook', x: 2760, y: 545, reward: 20, found: false },
    { id: 'old-mill-well', name: 'Old Mill Granary', x: 3560, y: 2420, reward: 20, found: false },
    { id: 'highcrown-cairn', name: 'Highcrown Cairn', x: 4260, y: 1020, reward: 20, found: false },
  ];

  return {
    npcs,
    tasks,
    discoveries,
    activeIndex: 0,
    completedAll: false,
    radiantTargetIndex: 0,

    getActiveTask() {
      if (this.completedAll) {
        const npc = npcs[this.radiantTargetIndex % npcs.length];
        return {
          id: 'free-roam',
          index: 4,
          title: `Express Post to ${npc.name}`,
          targetNpcId: npc.id,
          reward: 40,
          hint: 'Master Courier Free-Roam · Explore or deliver express parcels',
          unlockText: null,
        };
      }
      return tasks[this.activeIndex];
    },

    getNpcById(id) {
      return npcs.find((n) => n.id === id) ?? npcs[0];
    },

    getActiveTarget() {
      const task = this.getActiveTask();
      return this.getNpcById(task.targetNpcId);
    },

    findNearbyNpc(x, y, maxDist = 78) {
      let best = null;
      let bestDist = maxDist;
      for (const npc of npcs) {
        const d = Math.hypot(x - npc.x, y - npc.y);
        if (d < bestDist) {
          bestDist = d;
          best = npc;
        }
      }
      return best;
    },

    checkDiscoveries(x, y) {
      const newlyFound = [];
      for (const spot of discoveries) {
        if (!spot.found && Math.hypot(x - spot.x, y - spot.y) < 76) {
          spot.found = true;
          newlyFound.push(spot);
        }
      }
      return newlyFound;
    },

    tryDeliver(x, y, state) {
      const target = this.getActiveTarget();
      if (Math.hypot(x - target.x, y - target.y) > 88) {
        return null;
      }
      const task = this.getActiveTask();
      state.coins += task.reward;

      if (!this.completedAll) {
        if (task.id === 'task-2') {
          state.vehicle.turboUnlocked = true;
        }
        if (task.id === 'task-3') {
          state.world.gate.unlocked = true;
        }
        if (this.activeIndex + 1 < tasks.length) {
          this.activeIndex += 1;
        } else {
          this.completedAll = true;
          state.summitReached = true;
          this.radiantTargetIndex = 0;
        }
      } else {
        this.radiantTargetIndex = (this.radiantTargetIndex + 2) % npcs.length;
      }

      return {
        completedTask: task,
        recipient: target,
      };
    },
  };
}
